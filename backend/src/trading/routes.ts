import { Router, Request, Response } from 'express';
import { query } from '../utils/db';
import { getCache, setCache } from '../utils/redis';
import { TradeQuoteRequest, TradeQuoteResponse, MarketPriceData } from '../types';

const router = Router();

const SCALE = BigInt(1e18);
const FEE_BASIS_POINTS = 50n; // 0.5%
const BASIS_POINTS = 10000n;

/**
 * Calculate AMM price based on liquidity pools
 */
function calculatePrice(liquidityOutcome: bigint, totalLiquidity: bigint): bigint {
    if (totalLiquidity === 0n) {
        return SCALE / 2n; // Default 0.50
    }

    let price = (liquidityOutcome * SCALE) / totalLiquidity;

    // Ensure price is between 0.01 and 0.99
    const minPrice = SCALE / 100n;
    const maxPrice = (99n * SCALE) / 100n;

    if (price < minPrice) price = minPrice;
    if (price > maxPrice) price = maxPrice;

    return price;
}

/**
 * GET /api/trade/quote
 * Get a quote for buying or selling shares
 */
router.post('/quote', async (req: Request, res: Response) => {
    try {
        const { marketId, outcomeId, amount, tradeType }: TradeQuoteRequest = req.body;

        if (!marketId || outcomeId === undefined || !amount || !tradeType) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Get market liquidity from cache or DB
        const cacheKey = `market:${marketId}:liquidity`;
        let liquidityData = await getCache(cacheKey);

        if (!liquidityData) {
            // Fetch from DB (or contract in production)
            const result = await query(
                'SELECT liquidity_yes, liquidity_no FROM market_liquidity WHERE market_id = $1',
                [marketId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({ error: 'Market not found' });
            }

            liquidityData = JSON.stringify({
                yes: result.rows[0].liquidity_yes,
                no: result.rows[0].liquidity_no,
            });

            await setCache(cacheKey, liquidityData, 10); // cache for 10 seconds
        }

        const liquidity = JSON.parse(liquidityData);
        const liquidityYes = BigInt(liquidity.yes);
        const liquidityNo = BigInt(liquidity.no);
        const totalLiquidity = liquidityYes + liquidityNo;

        const amountBigInt = BigInt(amount);
        const price = calculatePrice(
            outcomeId === 1 ? liquidityYes : liquidityNo,
            totalLiquidity
        );

        let shares: bigint;
        let fee: bigint;
        let slippage: number;

        if (tradeType === 'buy') {
            fee = (amountBigInt * FEE_BASIS_POINTS) / BASIS_POINTS;
            const netAmount = amountBigInt - fee;
            shares = (netAmount * SCALE) / price;
            slippage = 0; // calculate based on liquidity depth
        } else {
            // Sell
            const grossPayout = (amountBigInt * price) / SCALE;
            fee = (grossPayout * FEE_BASIS_POINTS) / BASIS_POINTS;
            shares = grossPayout - fee;
            slippage = 0;
        }

        const quote: TradeQuoteResponse = {
            shares: shares.toString(),
            price: price.toString(),
            fee: fee.toString(),
            slippage,
        };

        res.json(quote);
    } catch (error) {
        console.error('Error generating quote:', error);
        res.status(500).json({ error: 'Failed to generate quote' });
    }
});

/**
 * POST /api/trade/execute
 * Execute a trade (buy or sell)
 */
router.post('/execute', async (req: Request, res: Response) => {
    try {
        const { userId, marketId, outcomeId, shares, tradeType } = req.body;

        if (!userId || !marketId || outcomeId === undefined || !shares || !tradeType) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Get current price
        const cacheKey = `market:${marketId}:liquidity`;
        const liquidityData = await getCache(cacheKey);

        if (!liquidityData) {
            return res.status(404).json({ error: 'Market not found' });
        }

        const liquidity = JSON.parse(liquidityData);
        const liquidityYes = BigInt(liquidity.yes);
        const liquidityNo = BigInt(liquidity.no);
        const price = calculatePrice(
            outcomeId === 1 ? liquidityYes : liquidityNo,
            liquidityYes + liquidityNo
        );

        // Record trade in DB
        const result = await query(`
      INSERT INTO trades (user_id, market_id, outcome_id, shares, entry_price, trade_type)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [userId, marketId, outcomeId, shares, price.toString(), tradeType]);

        // Update user position
        await query(`
      INSERT INTO positions (user_id, market_id, outcome_id, total_shares, avg_entry_price)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (user_id, market_id, outcome_id) 
      DO UPDATE SET 
        total_shares = positions.total_shares + EXCLUDED.total_shares,
        avg_entry_price = (
          (positions.avg_entry_price::numeric * positions.total_shares::numeric + 
           EXCLUDED.avg_entry_price::numeric * EXCLUDED.total_shares::numeric) /
          (positions.total_shares::numeric + EXCLUDED.total_shares::numeric)
        )::text
    `, [userId, marketId, outcomeId, shares, price.toString()]);

        res.json({
            success: true,
            tradeId: result.rows[0].id,
            price: price.toString(),
            shares,
        });
    } catch (error) {
        console.error('Error executing trade:', error);
        res.status(500).json({ error: 'Failed to execute trade' });
    }
});

/**
 * GET /api/trade/history/:userId
 * Get trade history for a user
 */
router.get('/history/:userId', async (req: Request, res: Response) => {
    try {
        const { userId } = req.params;
        const { limit = '50', offset = '0' } = req.query;

        const result = await query(`
      SELECT t.*, m.title as market_title
      FROM trades t
      JOIN markets m ON t.market_id = m.id
      WHERE t.user_id = $1
      ORDER BY t.timestamp DESC
      LIMIT $2 OFFSET $3
    `, [userId, limit, offset]);

        res.json({ trades: result.rows });
    } catch (error) {
        console.error('Error fetching trade history:', error);
        res.status(500).json({ error: 'Failed to fetch trade history' });
    }
});

/**
 * GET /api/trade/prices/:marketId
 * Get current market prices
 */
router.get('/prices/:marketId', async (req: Request, res: Response) => {
    try {
        const { marketId } = req.params;

        const result = await query(
            'SELECT * FROM market_liquidity WHERE market_id = $1',
            [marketId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Market not found' });
        }

        const row = result.rows[0];
        const liquidityYes = BigInt(row.liquidity_yes);
        const liquidityNo = BigInt(row.liquidity_no);
        const totalLiquidity = liquidityYes + liquidityNo;

        const yesPrice = calculatePrice(liquidityYes, totalLiquidity);
        const noPrice = calculatePrice(liquidityNo, totalLiquidity);

        const prices: MarketPriceData = {
            marketId: parseInt(marketId),
            yesPrice: yesPrice.toString(),
            noPrice: noPrice.toString(),
            volume24h: row.volume_24h || '0',
            liquidity: {
                yes: liquidityYes.toString(),
                no: liquidityNo.toString(),
            },
            timestamp: new Date(),
        };

        // Cache the result
        await setCache(`market:${marketId}:price`, JSON.stringify(prices), 5);

        res.json(prices);
    } catch (error) {
        console.error('Error fetching prices:', error);
        res.status(500).json({ error: 'Failed to fetch prices' });
    }
});

export default router;
