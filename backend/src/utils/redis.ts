import { createClient } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

let redisClient: ReturnType<typeof createClient> | null = null;
const inMemoryCache = new Map<string, { value: string; expires: number }>();

const USE_REDIS = process.env.REDIS_URL && process.env.USE_REDIS !== 'false';

if (USE_REDIS) {
    redisClient = createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379',
    });

    redisClient.on('error', (err) => console.warn('Redis Client Error (using in-memory fallback):', err.message));
    redisClient.on('connect', () => console.log('✅ Redis connected'));
} else {
    console.log('ℹ️  Using in-memory cache (Redis disabled)');
}

export const connectRedis = async () => {
    if (redisClient) {
        try {
            await redisClient.connect();
        } catch (error) {
            console.warn('⚠️  Redis connection failed, using in-memory cache');
            redisClient = null;
        }
    }
};

export const setCache = async (key: string, value: string, ttl: number = 60) => {
    if (redisClient?.isOpen) {
        await redisClient.setEx(key, ttl, value);
    } else {
        // In-memory fallback
        inMemoryCache.set(key, {
            value,
            expires: Date.now() + ttl * 1000,
        });
    }
};

export const getCache = async (key: string): Promise<string | null> => {
    if (redisClient?.isOpen) {
        return await redisClient.get(key);
    } else {
        // In-memory fallback
        const cached = inMemoryCache.get(key);
        if (cached && cached.expires > Date.now()) {
            return cached.value;
        }
        if (cached) {
            inMemoryCache.delete(key);
        }
        return null;
    }
};

export const deleteCache = async (key: string) => {
    if (redisClient?.isOpen) {
        await redisClient.del(key);
    } else {
        inMemoryCache.delete(key);
    }
};

export default redisClient;
