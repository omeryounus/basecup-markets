import { Router, Request, Response } from 'express';
import { query } from '../utils/db';

const router = Router();

/**
 * POST /api/premium/verify-payment
 * Verify x402 payment and grant premium access
 */
router.post('/verify-payment', async (req: Request, res: Response) => {
    try {
        const { userId, paymentId, transactionHash } = req.body;

        if (!userId || !paymentId) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // TODO: Integrate actual x402 payment verification
        // For MVP, we'll just simulate the verification
        console.log('Verifying payment:', { userId, paymentId, transactionHash });

        // Grant 30 days of premium access
        const premiumUntil = new Date();
        premiumUntil.setDate(premiumUntil.getDate() + 30);

        await query(
            'UPDATE users SET premium_until = $1 WHERE id = $2',
            [premiumUntil, userId]
        );

        res.json({
            success: true,
            premiumUntil: premiumUntil.toISOString(),
            message: 'Premium access granted for 30 days',
        });
    } catch (error) {
        console.error('Error verifying payment:', error);
        res.status(500).json({ error: 'Failed to verify payment' });
    }
});

/**
 * GET /api/premium/status/:userId
 * Check if user has active premium subscription
 */
router.get('/status/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;

        const result = await query(
            'SELECT premium_until FROM users WHERE id = $1',
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        const premiumUntil = result.rows[0].premium_until;
        const isPremium = premiumUntil && new Date(premiumUntil) > new Date();

        res.json({
            isPremium,
            premiumUntil: premiumUntil || null,
            daysRemaining: isPremium
                ? Math.ceil((new Date(premiumUntil).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                : 0,
        });
    } catch (error) {
        console.error('Error checking premium status:', error);
        res.status(500).json({ error: 'Failed to check premium status' });
    }
});

/**
 * POST /api/premium/cancel/:userId
 * Cancel premium subscription (prevent auto-renewal)
 */
router.post('/cancel/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;

        // TODO: Integrate with x402 to cancel recurring payment
        console.log('Canceling premium for user:', userId);

        // For now, just mark it in DB (premium_until stays but won't renew)
        res.json({
            success: true,
            message: 'Premium subscription will not renew',
        });
    } catch (error) {
        console.error('Error canceling premium:', error);
        res.status(500).json({ error: 'Failed to cancel subscription' });
    }
});

/**
 * GET /api/premium/features
 * Get list of premium features and pricing
 */
router.get('/features', async (req: Request, res: Response) => {
    res.json({
        pricing: {
            monthly: 9.99,
            currency: 'USD',
            paymentMethod: 'x402 (USDC)',
        },
        features: [
            {
                id: 'advanced_analytics',
                name: 'Advanced Analytics',
                description: 'Win probability models, line movement history, market depth',
                icon: '📊',
            },
            {
                id: 'custom_alerts',
                name: 'Custom Alerts',
                description: 'Price thresholds, favorite teams, pre-match notifications',
                icon: '🔔',
            },
            {
                id: 'private_leagues',
                name: 'Private Leagues',
                description: 'Create unlimited private competitions',
                icon: '🏆',
            },
            {
                id: 'pro_tools',
                name: 'Pro Trading Tools',
                description: 'Multi-market positions, portfolio analytics, export data',
                icon: '🎯',
            },
            {
                id: 'ad_free',
                name: 'Ad-Free Experience',
                description: 'Clean interface without sponsored content',
                icon: '✨',
            },
            {
                id: 'exclusive_badges',
                name: 'Exclusive Badges',
                description: 'Premium-only achievement NFTs',
                icon: '🎖️',
            },
        ],
    });
});

export default router;
