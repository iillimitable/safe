const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async (req, res, next) => {
    const token = req.header('x-auth-token');
    if (!token) return res.status(401).json({ message: 'No token, authorization denied' });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!decoded?.user?.id) {
            return res.status(401).json({ message: 'Token is not valid' });
        }

        const user = await User.findById(decoded.user.id).select('isBanned role');
        if (!user) {
            return res.status(401).json({ message: 'Account no longer exists' });
        }
        if (user.isBanned) {
            return res.status(403).json({ message: 'This account has been banned.' });
        }

        req.user = { id: String(user._id), role: user.role };
        next();
    } catch {
        res.status(401).json({ message: 'Token is not valid' });
    }
};
