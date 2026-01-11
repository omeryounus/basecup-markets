// API client for BaseCup Markets backend
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface Market {
    id: number;
    fixtureId: string;
    title: string;
    description: string;
    resolutionRules: string;
    marketType: string;
    outcomeCount: number;
    closeTime: string;
    contractAddress: string;
    isResolved: boolean;
    resolvedOutcome?: number;
    resolutionTime?: string;
    createdAt: string;
}

export interface MarketPrice {
    marketId: number;
    yesPrice: string;
    noPrice: string;
    volume24h: string;
    liquidity: {
        yes: string;
        no: string;
    };
}

export interface TradeQuote {
    shares: string;
    price: string;
    fee: string;
    slippage: number;
}

export interface Position {
    userId: string;
    marketId: number;
    outcomeId: number;
    totalShares: string;
    avgEntryPrice: string;
    marketTitle?: string;
    currentPrice?: string;
    unrealizedPnl?: string;
}

export interface LeaderboardEntry {
    userId: string;
    walletAddress: string;
    rank: number;
    accuracy: number;
    roi: number;
    streak: number;
    totalTrades: number;
}

class ApiClient {
    private baseUrl: string;

    constructor(baseUrl: string) {
        this.baseUrl = baseUrl;
    }

    private async fetch<T>(endpoint: string, options?: RequestInit): Promise<T> {
        const response = await fetch(`${this.baseUrl}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options?.headers,
            },
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.statusText}`);
        }

        return response.json();
    }

    // Markets
    async getMarkets(filter?: 'today' | 'tomorrow' | 'live'): Promise<{ markets: Market[] }> {
        const query = filter ? `?filter=${filter}` : '';
        return this.fetch(`/api/markets${query}`);
    }

    async getMarket(id: number): Promise<{ market: Market }> {
        return this.fetch(`/api/markets/${id}`);
    }

    // Trading
    async getMarketPrices(marketId: number): Promise<MarketPrice> {
        return this.fetch(`/api/trade/prices/${marketId}`);
    }

    async getTradeQuote(
        marketId: number,
        outcomeId: number,
        amount: string,
        tradeType: 'buy' | 'sell'
    ): Promise<TradeQuote> {
        return this.fetch('/api/trade/quote', {
            method: 'POST',
            body: JSON.stringify({
                marketId,
                outcomeId,
                amount,
                tradeType,
            }),
        });
    }

    async executeTrade(
        userId: string,
        marketId: number,
        outcomeId: number,
        shares: string,
        tradeType: 'buy' | 'sell'
    ): Promise<{ success: boolean; tradeId: string; price: string; shares: string }> {
        return this.fetch('/api/trade/execute', {
            method: 'POST',
            body: JSON.stringify({
                userId,
                marketId,
                outcomeId,
                shares,
                tradeType,
            }),
        });
    }

    // Scoring
    async getLeaderboard(
        period: 'daily' | 'weekly' | 'tournament' = 'weekly',
        limit: number = 100
    ): Promise<{ leaderboard: LeaderboardEntry[] }> {
        return this.fetch(`/api/scoring/leaderboard?period=${period}&limit=${limit}`);
    }

    async getUserStats(userId: string): Promise<{
        userId: string;
        accuracy: number;
        roi: number;
        totalTrades: number;
        wins: number;
        rank: number | null;
    }> {
        return this.fetch(`/api/scoring/user/${userId}`);
    }

    // Fixtures
    async getUpcomingFixtures(): Promise<{ fixtures: any[] }> {
        return this.fetch('/api/fixtures/upcoming');
    }

    async getLiveFixtures(): Promise<{ fixtures: any[] }> {
        return this.fetch('/api/fixtures/live');
    }
}

export const api = new ApiClient(API_BASE_URL);
