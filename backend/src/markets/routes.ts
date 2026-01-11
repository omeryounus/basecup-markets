import { Router, Request, Response } from 'express';
import { query } from '../utils/db';
import { Market, CreateMarketRequest } from '../types';
import { z } from 'zod';

const router = Router();

const createMarketSchema = z.object({
    fixtureId: z.string(),
    title: z.string().min(5),
    description: z.string(),
    resolutionRules: z.string().min(10),
    marketType: z.enum(['match_winner', 'both_teams_score', 'total_goals_ou', 'team_goals_ou']),
    outcomeCount: z.number().min(2).max(10),
    closeTime: z.string(),
});

/**
 * GET /api/markets
 * Get markets with optional filters
 */
router.get('/', async (req: Request, res: Response) => {
    try {
        const { filter, fixtureId } = req.query;

        let queryText = 'SELECT * FROM markets WHERE 1=1';
        const params: any[] = [];

        if (filter === 'today') {
            queryText += ' AND close_time::date = CURRENT_DATE';
        } else if (filter === 'tomorrow') {
            queryText += ' AND close_time::date = CURRENT_DATE + INTERVAL \'1 day\'';
        } else if (filter === 'live') {
            queryText += ' AND close_time < NOW() AND is_resolved = false';
        }

        if (fixtureId) {
            params.push(fixtureId);
            queryText += ` AND fixture_id = $${params.length}`;
        }

        queryText += ' ORDER BY close_time ASC';

        const result = await query(queryText, params);

        const markets: Market[] = result.rows.map(row => ({
            id: row.id,
            fixtureId: row.fixture_id,
            title: row.title,
            description: row.description,
            resolutionRules: row.resolution_rules,
            marketType: row.market_type,
            outcomeCount: row.outcome_count,
            closeTime: row.close_time,
            contractAddress: row.contract_address,
            isResolved: row.is_resolved,
            resolvedOutcome: row.resolved_outcome,
            resolutionTime: row.resolution_time,
            createdAt: row.created_at,
        }));

        res.json({ markets });
    } catch (error) {
        console.error('Error fetching markets:', error);
        res.status(500).json({ error: 'Failed to fetch markets' });
    }
});

/**
 * GET /api/markets/:id
 * Get market details by ID
 */
router.get('/:id', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await query('SELECT * FROM markets WHERE id = $1', [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Market not found' });
        }

        const row = result.rows[0];
        const market: Market = {
            id: row.id,
            fixtureId: row.fixture_id,
            title: row.title,
            description: row.description,
            resolutionRules: row.resolution_rules,
            marketType: row.market_type,
            outcomeCount: row.outcome_count,
            closeTime: row.close_time,
            contractAddress: row.contract_address,
            isResolved: row.is_resolved,
            resolvedOutcome: row.resolved_outcome,
            resolutionTime: row.resolution_time,
            createdAt: row.created_at,
        };

        res.json({ market });
    } catch (error) {
        console.error('Error fetching market:', error);
        res.status(500).json({ error: 'Failed to fetch market' });
    }
});

/**
 * POST /api/markets/create
 * Create a new market (admin only in production)
 */
router.post('/create', async (req: Request, res: Response) => {
    try {
        const validated = createMarketSchema.parse(req.body);

        // In production, this would interact with smart contracts
        const result = await query(`
      INSERT INTO markets (
        fixture_id, title, description, resolution_rules,
        market_type, outcome_count, close_time,
        contract_address, is_resolved
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `, [
            validated.fixtureId,
            validated.title,
            validated.description,
            validated.resolutionRules,
            validated.marketType,
            validated.outcomeCount,
            validated.closeTime,
            '0x0000000000000000000000000000000000000000', // Placeholder
            false,
        ]);

        const market: Market = {
            id: result.rows[0].id,
            fixtureId: result.rows[0].fixture_id,
            title: result.rows[0].title,
            description: result.rows[0].description,
            resolutionRules: result.rows[0].resolution_rules,
            marketType: result.rows[0].market_type,
            outcomeCount: result.rows[0].outcome_count,
            closeTime: result.rows[0].close_time,
            contractAddress: result.rows[0].contract_address,
            isResolved: false,
            createdAt: result.rows[0].created_at,
        };

        res.status(201).json({ market });
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ error: 'Validation failed', details: error.errors });
        }
        console.error('Error creating market:', error);
        res.status(500).json({ error: 'Failed to create market' });
    }
});

/**
 * POST /api/markets/:id/resolve
 * Resolve a market (admin/oracle only)
 */
router.post('/:id/resolve', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { outcome } = req.body;

        if (!outcome || typeof outcome !== 'number') {
            return res.status(400).json({ error: 'outcome is required' });
        }

        const result = await query(`
      UPDATE markets 
      SET is_resolved = true, resolved_outcome = $1, resolution_time = NOW()
      WHERE id = $2 AND is_resolved = false
      RETURNING *
    `, [outcome, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Market not found or already resolved' });
        }

        res.json({
            message: 'Market resolved successfully',
            marketId: id,
            outcome
        });
    } catch (error) {
        console.error('Error resolving market:', error);
        res.status(500).json({ error: 'Failed to resolve market' });
    }
});

export default router;
