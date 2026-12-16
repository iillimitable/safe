// src/index.js
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Required behind Vercel / reverse proxies so express-rate-limit reads client IP correctly
app.set('trust proxy', 1);

// Middleware
app.use(cors());
app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));

// Cached MongoDB connection for both local server and Vercel serverless functions
async function connectDB() {
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (!global._mongoosePromise) {
        if (!process.env.MONGODB_URI) {
            throw new Error('MONGODB_URI environment variable is not defined');
        }
        global._mongoosePromise = mongoose.connect(process.env.MONGODB_URI, {
            serverSelectionTimeoutMS: 8000,
        })
            .then((conn) => {
                console.log('MongoDB connected');
                return conn;
            })
            .catch((err) => {
                global._mongoosePromise = null;
                throw err;
            });
    }

    return global._mongoosePromise;
}

// Ensure DB connection is ready before handling API routes
app.use('/api', async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (err) {
        console.error('MongoDB connection error:', err.message);
        res.status(500).json({ message: 'Database connection error' });
    }
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/incidents', require('./routes/incidents'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/feedback', require('./routes/feedback'));

app.get('/', (req, res) => res.send('Safe Map API'));
app.get('/api', (req, res) => res.send('Safe Map API'));

if (require.main === module) {
    connectDB()
        .catch((err) => console.error('MongoDB connection error:', err.message));
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;
