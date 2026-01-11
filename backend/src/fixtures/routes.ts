import { Router, Request, Response } from 'express';
import { query } from '../utils/db';
import { Fixture } from '../types';

const router = Router();

/**
 * GET /api/fixtures/upcoming
 * Get upcoming fixtures (next 7 days)
 */
router.get('/upcoming', async (req: Request, res: Response) => {
    try {
        const result = await query(`
      SELECT * FROM fixtures 
      WHERE status = 'scheduled' 
      AND kickoff_time > NOW() 
      AND kickoff_time < NOW() + INTERVAL '7 days'
      ORDER BY kickoff_time ASC
    `);

        const fixtures: Fixture[] = result.rows.map(row => ({
            id: row.id,
            homeTeam: row.home_team,
            awayTeam: row.away_team,
            kickoffTime: row.kickoff_time,
            closeTime: row.close_time,
            status: row.status,
            venue: row.venue,
            stage: row.stage,
        }));

        res.json({ fixtures });
    } catch (error) {
        console.error('Error fetching upcoming fixtures:', error);
        res.status(500).json({ error: 'Failed to fetch fixtures' });
    }
});

/**
 * GET /api/fixtures/live
 * Get currently live fixtures
 */
router.get('/live', async (req: Request, res: Response) => {
    try {
        const result = await query(`
      SELECT * FROM fixtures 
      WHERE status = 'live'
      ORDER BY kickoff_time ASC
    `);

        const fixtures: Fixture[] = result.rows.map(row => ({
            id: row.id,
            homeTeam: row.home_team,
            awayTeam: row.away_team,
            kickoffTime: row.kickoff_time,
            closeTime: row.close_time,
            status: row.status,
            score: row.score,
            venue: row.venue,
            stage: row.stage,
        }));

        res.json({ fixtures });
    } catch (error) {
        console.error('Error fetching live fixtures:', error);
        res.status(500).json({ error: 'Failed to fetch fixtures' });
    }
});

/**
 * GET /api/fixtures/:id
 * Get fixture details by ID
 */
router.get('/:id', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await query('SELECT * FROM fixtures WHERE id = $1', [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Fixture not found' });
        }

        const row = result.rows[0];
        const fixture: Fixture = {
            id: row.id,
            homeTeam: row.home_team,
            awayTeam: row.away_team,
            kickoffTime: row.kickoff_time,
            closeTime: row.close_time,
            status: row.status,
            score: row.score,
            venue: row.venue,
            stage: row.stage,
        };

        res.json({ fixture });
    } catch (error) {
        console.error('Error fetching fixture:', error);
        res.status(500).json({ error: 'Failed to fetch fixture' });
    }
});

/**
 * GET /api/fixtures/:id/result
 * Get final result for a finished fixture
 */
router.get('/:id/result', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await query(
            'SELECT * FROM fixtures WHERE id = $1 AND status = $2',
            [id, 'finished']
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Fixture not finished or not found' });
        }

        const row = result.rows[0];
        res.json({
            fixtureId: row.id,
            homeTeam: row.home_team,
            awayTeam: row.away_team,
            score: row.score,
            winner: row.score?.home > row.score?.away ? 'home' :
                row.score?.home < row.score?.away ? 'away' : 'draw',
        });
    } catch (error) {
        console.error('Error fetching fixture result:', error);
        res.status(500).json({ error: 'Failed to fetch result' });
    }
});

export default router;
