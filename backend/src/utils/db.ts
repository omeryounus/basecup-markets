import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const USE_DB = process.env.DB_HOST && process.env.USE_DB !== 'false';

// Mock data store for demo mode
const mockData = {
    markets: [
        {
            id: 1,
            fixture_id: 'wc2026_001',
            title: 'Argentina vs France - Winner',
            description: 'Predict the winner of the World Cup 2026 Final',
            resolution_rules: 'Resolves YES if Argentina wins at full-time (90 min + stoppage). Extra time and penalties do not count.',
            market_type: 'match_winner',
            outcome_count: 2,
            close_time: '2026-07-19T19:55:00Z',
            contract_address: '0x0000000000000000000000000000000000000000',
            is_resolved: false,
            created_at: new Date().toISOString(),
        },
    ],
    liquidity: new Map([
        [1, { liquidity_yes: '5000000000000000000000', liquidity_no: '5000000000000000000000', volume_24h: '1234000000000000000000' }],
    ]),
    trades: [],
    positions: new Map(),
    leaderboard: [],
};

export const pool = USE_DB ? new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'basecup_markets',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
}) : null;

if (pool) {
    pool.on('connect', () => {
        console.log('✅ Database connected');
    });

    pool.on('error', (err) => {
        console.error('❌ Database error:', err);
    });
} else {
    console.log('ℹ️  Using mock data (PostgreSQL disabled)');
}

export const query = async (text: string, params?: any[]) => {
    if (pool) {
        const start = Date.now();
        try {
            const res = await pool.query(text, params);
            const duration = Date.now() - start;
            console.log('Executed query', { text: text.substring(0, 50), duration, rows: res.rowCount });
            return res;
        } catch (error: any) {
            console.warn('⚠️  DB query failed, using mock data:', error.message);
            return mockQuery(text, params);
        }
    }

    return mockQuery(text, params);
};

function mockQuery(text: string, params?: any[]) {
    const textLower = text.toLowerCase();

    // Markets queries
    if (textLower.includes('from markets')) {
        if (textLower.includes('where id =')) {
            const searchId = params?.[0];
            const market = mockData.markets.find(m => m.id == searchId); // Use == for type coercion
            return { rows: market ? [market] : [], rowCount: market ? 1 : 0 };
        }
        return { rows: mockData.markets, rowCount: mockData.markets.length };
    }

    // Market liquidity
    if (textLower.includes('from market_liquidity')) {
        const marketId = parseInt(params?.[0] || '1');
        const liq = mockData.liquidity.get(marketId);
        return { rows: liq ? [liq] : [], rowCount: liq ? 1 : 0 };
    }

    // Leaderboard
    if (textLower.includes('from leaderboard')) {
        return { rows: mockData.leaderboard, rowCount: 0 };
    }

    // INSERT queries - just return success
    if (textLower.includes('insert')) {
        return { rows: [{ id: Math.random() }], rowCount: 1 };
    }

    // Default empty response
    return { rows: [], rowCount: 0 };
}

export default pool;
