const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Report = require('../models/Report');
const { calculateSafetyScore, aggregateSafetyReports } = require('../utils/scoring');

const DEFAULT_RADIUS_METERS = 250;

// Helper to normalize area name for consistent searching (lowercase, alphanumeric only)
const normalizeAreaName = (name) => {
    return typeof name === 'string' ? name.toLowerCase().replace(/[^a-z0-9]/g, '') : '';
};

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseCoordinates = (rawLat, rawLon) => {
    const lat = Number(rawLat);
    const lon = Number(rawLon);

    if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lon) ||
        lat < -90 ||
        lat > 90 ||
        lon < -180 ||
        lon > 180 ||
        (lat === 0 && lon === 0)
    ) {
        return null;
    }

    return { lat, lon };
};

const hasAllRequiredResponses = (responses) => {
    if (!responses || typeof responses !== 'object') return false;
    const requiredKeys = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10', 'q11', 'q12', 'q13'];
    for (const key of requiredKeys) {
        if (responses[key] === undefined || responses[key] === null || String(responses[key]).trim() === '') {
            return false;
        }
    }
    const q14 = responses.q14;
    return Array.isArray(q14) ? q14.length > 0 : Boolean(q14 && String(q14).trim() !== '');
};

// Submit Report
router.post('/', auth, async (req, res) => {
    try {
        const { areaName, pincode, location, latitude, longitude, responses, comments } = req.body;

        const trimmedArea = typeof areaName === 'string' ? areaName.trim() : '';
        if (!trimmedArea) {
            return res.status(400).json({ message: 'Please provide a valid area or location name.' });
        }

        const coords = parseCoordinates(
            location?.lat ?? latitude,
            location?.lon ?? location?.lng ?? longitude
        );
        if (!coords) {
            return res.status(400).json({ message: 'Please select a valid location on the map before submitting.' });
        }

        if (!hasAllRequiredResponses(responses) || !comments || !String(comments).trim()) {
            return res.status(400).json({ message: 'Please complete all 15 safety questionnaire fields.' });
        }

        const score = calculateSafetyScore(responses);
        const parsedPlaceId = Number(location?.place_id);

        const newReport = new Report({
            userId: req.user.id,
            areaName: trimmedArea,
            normalizedAreaName: normalizeAreaName(trimmedArea),
            pincode: typeof pincode === 'string' ? pincode.trim() : '',
            latitude: coords.lat,
            longitude: coords.lon,
            location: {
                type: 'Point',
                coordinates: [coords.lon, coords.lat],
                place_id: Number.isFinite(parsedPlaceId) ? parsedPlaceId : undefined,
                display_name: (location?.display_name && String(location.display_name).trim()) || trimmedArea,
            },
            responses,
            comments: String(comments).trim(),
            calculatedSafetyScore: score,
        });

        await newReport.save();
        res.status(201).json(newReport);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

// Get and aggregate reports within a 250-meter radius of selected coordinates
router.get('/nearby', async (req, res) => {
    try {
        const coords = parseCoordinates(req.query.lat, req.query.lon ?? req.query.lng);
        if (!coords) {
            return res.status(400).json({ message: 'Please provide valid latitude and longitude coordinates.' });
        }

        const requestedRadius = Number(req.query.radius);
        const radiusMeters = Number.isFinite(requestedRadius) && requestedRadius > 0
            ? Math.min(requestedRadius, 5000)
            : DEFAULT_RADIUS_METERS;

        const reports = await Report.find({
            location: {
                $nearSphere: {
                    $geometry: {
                        type: 'Point',
                        coordinates: [coords.lon, coords.lat],
                    },
                    $maxDistance: radiusMeters,
                },
            },
            $or: [
                { 'location.coordinates.0': { $ne: 0 } },
                { 'location.coordinates.1': { $ne: 0 } },
            ],
        })
            .populate('userId', 'gender')
            .sort({ createdAt: -1 });

        const aggregated = aggregateSafetyReports(reports);

        res.json({
            radiusMeters,
            center: coords,
            ...aggregated,
        });
    } catch (err) {
        console.error('Nearby report aggregation error:', err.message);
        res.status(500).json({ message: 'Server Error' });
    }
});

// Get reports by area name and/or pincode (legacy text search)
router.get('/search', async (req, res) => {
    try {
        const { areaName, pincode } = req.query;
        const query = {};

        if (typeof areaName === 'string' && areaName.trim()) {
            const cleanSearch = normalizeAreaName(areaName);

            if (cleanSearch.length > 0) {
                query.normalizedAreaName = { $regex: cleanSearch, $options: 'i' };
            } else {
                query.areaName = { $regex: escapeRegex(areaName.trim()), $options: 'i' };
            }
        }

        if (typeof pincode === 'string' && pincode.trim()) {
            query.pincode = pincode.trim();
        }

        if (!areaName && !pincode) {
            return res.status(400).json({ msg: 'Please provide area name or pincode' });
        }

        const reports = await Report.find(query).populate('userId', 'gender');
        res.json(reports);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get reports by location with radius aggregation (legacy/map support)
router.get('/location/:placeId', async (req, res) => {
    try {
        const coords = parseCoordinates(req.query.lat, req.query.lon);
        if (!coords) {
            const reports = await Report.find({ 'location.place_id': parseInt(req.params.placeId, 10) }).populate('userId', 'gender');
            return res.json(reports);
        }

        const reports = await Report.find({
            location: {
                $nearSphere: {
                    $geometry: { type: 'Point', coordinates: [coords.lon, coords.lat] },
                    $maxDistance: DEFAULT_RADIUS_METERS,
                },
            },
        }).populate('userId', 'gender');

        res.json(reports);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

// Get reports by user
router.get('/user', auth, async (req, res) => {
    try {
        const reports = await Report.find({ userId: req.user.id }).sort({ createdAt: -1 });
        res.json(reports);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
});

module.exports = router;
