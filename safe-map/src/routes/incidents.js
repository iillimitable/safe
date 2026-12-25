const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const auth = require('../middleware/auth');
const Incident = require('../models/Incident');

/**
 * Extract authenticated user ID when a valid JWT is present on public/optional-auth reads.
 */
function getOptionalUserId(req) {
    const token = req.header('x-auth-token');
    if (!token) return null;
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        return decoded?.user?.id ? String(decoded.user.id) : null;
    } catch {
        return null;
    }
}

/**
 * Serialize an incident document with vote totals and the current user's vote,
 * without exposing raw voter user ID arrays.
 */
function formatIncident(incident, currentUserId = null) {
    const obj = typeof incident.toObject === 'function' ? incident.toObject() : { ...incident };
    const supports = Array.isArray(obj.supports) ? obj.supports : [];
    const disputes = Array.isArray(obj.disputes) ? obj.disputes : [];

    let userVote = null;
    if (currentUserId) {
        const uid = String(currentUserId);
        if (supports.some((id) => String(id) === uid)) {
            userVote = 'support';
        } else if (disputes.some((id) => String(id) === uid)) {
            userVote = 'dispute';
        }
    }

    delete obj.supports;
    delete obj.disputes;

    return {
        ...obj,
        supportCount: supports.length,
        disputeCount: disputes.length,
        userVote,
    };
}

// Submit Incident
router.post('/', auth, async (req, res) => {
    try {
        const { type, description, date, time, state, city, location } = req.body;
        const lat = Number(location?.lat);
        const lon = Number(location?.lon);

        if (
            !type ||
            !description ||
            !String(description).trim() ||
            !date ||
            !time ||
            !state ||
            !city ||
            !Number.isFinite(lat) ||
            !Number.isFinite(lon) ||
            lat < -90 ||
            lat > 90 ||
            lon < -180 ||
            lon > 180
        ) {
            return res.status(400).json({ message: 'Please provide all incident details and a valid map location.' });
        }

        const newIncident = new Incident({
            userId: req.user.id,
            type: String(type).trim(),
            description: String(description).trim(),
            date: String(date).trim(),
            time: String(time).trim(),
            state: String(state).trim(),
            city: String(city).trim(),
            location: {
                type: 'Point',
                coordinates: [lon, lat],
            },
        });

        await newIncident.save();
        res.json(formatIncident(newIncident, req.user.id));
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get incidents by user
router.get('/user', auth, async (req, res) => {
    try {
        const incidents = await Incident.find({ userId: new mongoose.Types.ObjectId(req.user.id) }).sort({ createdAt: -1 });
        res.json(incidents.map((inc) => formatIncident(inc, req.user.id)));
    } catch (err) {
        console.error('Error in /api/incidents/user:', err.message);
        res.status(500).send('Server Error');
    }
});

// Get incidents by state, city or proximity
router.get('/', async (req, res) => {
    try {
        const { state, city, lat, lon, radius } = req.query;
        const currentUserId = getOptionalUserId(req);
        const query = {};
        if (state) query.state = state;
        if (city) query.city = city;

        if (lat && lon) {
            const latitude = parseFloat(lat);
            const longitude = parseFloat(lon);
            const searchRadius = parseFloat(radius) || 10000; // Default 10km

            query.location = {
                $near: {
                    $geometry: {
                        type: 'Point',
                        coordinates: [longitude, latitude],
                    },
                    $maxDistance: searchRadius,
                },
            };

            const incidents = await Incident.find(query);
            return res.json(incidents.map((inc) => formatIncident(inc, currentUserId)));
        }

        const incidents = await Incident.find(query).sort({ date: -1, time: -1 });
        res.json(incidents.map((inc) => formatIncident(inc, currentUserId)));
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Toggle Support or Dispute vote on an incident (logged-in users only, 1 vote per user)
router.post('/:id/vote', auth, async (req, res) => {
    try {
        const { id } = req.params;
        const { voteType } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: 'Invalid incident ID' });
        }

        if (voteType !== 'support' && voteType !== 'dispute') {
            return res.status(400).json({ message: 'voteType must be "support" or "dispute"' });
        }

        const incident = await Incident.findById(id).select('supports disputes');
        if (!incident) {
            return res.status(404).json({ message: 'Incident not found' });
        }

        const userObjectId = new mongoose.Types.ObjectId(req.user.id);
        const uid = String(req.user.id);
        const alreadySupported = (incident.supports || []).some((v) => String(v) === uid);
        const alreadyDisputed = (incident.disputes || []).some((v) => String(v) === uid);

        let update;
        if (voteType === 'support') {
            update = alreadySupported
                ? { $pull: { supports: userObjectId, disputes: userObjectId } }
                : { $addToSet: { supports: userObjectId }, $pull: { disputes: userObjectId } };
        } else {
            update = alreadyDisputed
                ? { $pull: { supports: userObjectId, disputes: userObjectId } }
                : { $addToSet: { disputes: userObjectId }, $pull: { supports: userObjectId } };
        }

        const updated = await Incident.findByIdAndUpdate(id, update, { new: true });
        if (!updated) {
            return res.status(404).json({ message: 'Incident not found' });
        }

        res.json(formatIncident(updated, req.user.id));
    } catch (err) {
        console.error('Error voting on incident:', err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
