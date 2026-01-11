import { Router, Request, Response } from 'express';
import { query } from '../utils/db';
import { LeaderboardEntry } from '../types';
import cron from 'node-cron';

const router = Router();

/**
 * Calculate user accuracy and ROI
 */
async function calculateUserStats(userId: string) {
    // Get all resolved positions
    const result = await query(`
    SELECT 
      p.user_id,
      p.market_id,
      p.outcome_id,
      p.total_shares,
      p.avg_entry_price,
      m.resolved_outcome,
      m.is_resolved
    FROM positions p
    JOIN markets m ON p.market_id = m.id
    WHERE p.user_id = $1 AND m.is_resolved = true
  `, [userId]);

    let wins = 0;
    let totalTrades = result.rows.length;
    let totalPnl = 0n;
    let totalInvested = 0n;

    for (const row of result.rows) {
        const shares = BigInt(row.total_shares);
        const entryPrice = BigInt(row.avg_entry_price);
        const invested = (shares * entryPrice) / BigInt(1e18);

        totalInvested += invested;

        if (row.outcome_id === row.resolved_outcome) {
            // Win: each share worth 1 credit
            wins++;
            totalPnl += shares - invested;
        } else {
            // Loss: shares worth 0
            totalPnl -= invested;
        }
    }

    const accuracy = totalTrades > 0 ? (wins / totalTrades) * 100 : 0;
    const roi = totalInvested > 0n
        ? Number((totalPnl * 10000n) / totalInvested) / 100
        : 0;

    return { accuracy, roi, totalTrades, wins };
}

/**
 * GET /api/scoring/leaderboard
 * Get leaderboard for a period
 */
router.get('/leaderboard', async (req: Request, res: Response) => {
    try {
        const { period = 'weekly', limit = 100 } = req.query;

        const result = await query(`
      SELECT * FROM leaderboard 
      WHERE period = $1 
      ORDER BY rank ASC 
      LIMIT $2
    `, [period, limit]);

        const leaderboard: LeaderboardEntry[] = result.rows.map(row => ({
            userId: row.user_id,
            walletAddress: row.wallet_address,
            rank: row.rank,
            accuracy: row.accuracy,
            roi: row.roi,
            streak: row.streak,
            totalTrades: row.total_trades,
            period: row.period,
            updatedAt: row.updated_at,
        }));

        res.json({ leaderboard });
    } catch (error) {
        console.error('Error fetching leaderboard:', error);
        res.status(500).json({ error: 'Failed to fetch leaderboard' });
    }
});

/**
 * GET /api/scoring/user/:userId
 * Get user stats including rank
 */
router.get('/user/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;

        const stats = await calculateUserStats(userId);

        // Get user rank from latest leaderboard
        const rankResult = await query(`
      SELECT rank, period FROM leaderboard 
      WHERE user_id = $1 
      ORDER BY updated_at DESC 
      LIMIT 1
    `, [userId]);

        const userStats = {
            userId,
            accuracy: stats.accuracy,
            roi: stats.roi,
            totalTrades: stats.totalTrades,
            wins: stats.wins,
            rank: rankResult.rows[0]?.rank || null,
            period: rankResult.rows[0]?.period || null,
        };

        res.json(userStats);
    } catch (error) {
        console.error('Error fetching user stats:', error);
        res.status(500).json({ error: 'Failed to fetch user stats' });
    }
});

/**
 * Update leaderboard (called by cron job)
 */
export async function updateLeaderboard(period: 'daily' | 'weekly' | 'tournament') {
    console.log(`Updating ${period} leaderboard...`);

    try {
        // Get all users with trades
        const usersResult = await query('SELECT DISTINCT user_id FROM trades');

        const userStats = [];

        for (const user of usersResult.rows) {
            const stats = await calculateUserStats(user.user_id);

            // Get wallet address
            const userResult = await query(
                'SELECT wallet_address FROM users WHERE id = $1',
                [user.user_id]
            );

            userStats.push({
                userId: user.user_id,
                walletAddress: userResult.rows[0]?.wallet_address || '',
                accuracy: stats.accuracy,
                roi: stats.roi,
                totalTrades: stats.totalTrades,
            });
        }

        // Sort by ROI, then accuracy
        userStats.sort((a, b) => {
            if (Math.abs(a.roi - b.roi) > 0.01) {
                return b.roi - a.roi; // Higher ROI first
            }
            return b.accuracy - a.accuracy; // Higher accuracy if ROI tied
        });

        // Clear existing leaderboard for this period
        await query('DELETE FROM leaderboard WHERE period = $1', [period]);

        // Insert new rankings
        for (let i = 0; i < userStats.length; i++) {
            await query(`
        INSERT INTO leaderboard (
          user_id, wallet_address, rank, accuracy, roi, 
          total_trades, period, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
      `, [
                userStats[i].userId,
                userStats[i].walletAddress,
                i + 1, // rank
                userStats[i].accuracy,
                userStats[i].roi,
                userStats[i].totalTrades,
                period,
            ]);
        }

        console.log(`✅ ${period} leaderboard updated with ${userStats.length} users`);
    } catch (error) {
        console.error(`❌ Error updating ${period} leaderboard:`, error);
    }
}

// Schedule leaderboard updates
export function scheduleLeaderboardJobs() {
    // Daily leaderboard: update every day at midnight
    cron.schedule('0 0 * * *', () => {
        updateLeaderboard('daily');
    });

    // Weekly leaderboard: update every Monday at midnight
    cron.schedule('0 0 * * 1', () => {
        updateLeaderboard('weekly');
    });

    // Tournament leaderboard: update every 5 minutes during tournament
    cron.schedule('*/5 * * * *', () => {
        updateLeaderboard('tournament');
    });

    console.log('✅ Leaderboard cron jobs scheduled');
}

export default router;
