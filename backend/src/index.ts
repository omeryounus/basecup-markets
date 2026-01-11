import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectRedis } from './utils/redis';
import pool from './utils/db';

// Routes
import fixturesRoutes from './fixtures/routes';
import marketsRoutes from './markets/routes';
import tradingRoutes from './trading/routes';
import scoringRoutes, { scheduleLeaderboardJobs } from './scoring/routes';
import premiumRoutes from './premium/routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
    console.log(`${req.method} ${req.path}`);
    next();
});

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        mode: pool ? 'database' : 'mock',
    });
});

// API Routes
app.use('/api/fixtures', fixturesRoutes);
app.use('/api/markets', marketsRoutes);
app.use('/api/trade', tradingRoutes);
app.use('/api/scoring', scoringRoutes);
app.use('/api/premium', premiumRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Error:', err);
    res.status(500).json({
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
});

// Start server
async function start() {
    try {
        // Try to connect to Redis (optional)
        try {
            await connectRedis();
        } catch (error) {
            console.warn('⚠️  Redis not available, using in-memory cache');
        }

        // Try database connection (optional)
        if (pool) {
            try {
                await pool.query('SELECT NOW()');
                console.log('✅ Database connection verified');
            } catch (error) {
                console.warn('⚠️  Database not available, using mock data');
            }
        }

        // Schedule cron jobs (only if DB is available)
        if (pool) {
            try {
                scheduleLeaderboardJobs();
            } catch (error) {
                console.warn('⚠️  Cron jobs disabled (no DB)');
            }
        }

        app.listen(PORT, () => {
            console.log(`\n🚀 BaseCup Markets API running on port ${PORT}`);
            console.log(`📊 Mode: ${pool ? 'Full (DB + Cache)' : 'Demo (Mock Data)'}`);
            console.log(`\n📍 Endpoints:`);
            console.log(`   Health: http://localhost:${PORT}/health`);
            console.log(`   Markets: http://localhost:${PORT}/api/markets`);
            console.log(`   Trading: http://localhost:${PORT}/api/trade`);
            console.log(`   Leaderboard: http://localhost:${PORT}/api/scoring/leaderboard`);
        });
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
}

start();
