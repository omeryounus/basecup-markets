// Database schema types
export interface Fixture {
    id: string;
    homeTeam: string;
    awayTeam: string;
    kickoffTime: Date;
    closeTime: Date;
    status: 'scheduled' | 'live' | 'finished';
    score?: {
        home: number;
        away: number;
    };
    venue?: string;
    stage: 'group' | 'r16' | 'qf' | 'sf' | 'final';
}

export interface Market {
    id: number;
    fixtureId: string;
    title: string;
    description: string;
    resolutionRules: string;
    marketType: 'match_winner' | 'both_teams_score' | 'total_goals_ou' | 'team_goals_ou';
    outcomeCount: number;
    closeTime: Date;
    contractAddress: string;
    isResolved: boolean;
    resolvedOutcome?: number;
    resolutionTime?: Date;
    createdAt: Date;
}

export interface Trade {
    id: string;
    userId: string;
    marketId: number;
    outcomeId: number;
    shares: string; // BigInt as string
    entryPrice: string; // BigInt as string
    tradeType: 'buy' | 'sell';
    timestamp: Date;
}

export interface Position {
    userId: string;
    marketId: number;
    outcomeId: number;
    totalShares: string;
    avgEntryPrice: string;
    currentPrice?: string;
    unrealizedPnl?: string;
}

export interface User {
    id: string;
    walletAddress: string;
    playCredits: string;
    premiumUntil?: Date;
    favoriteTeams: string[];
    createdAt: Date;
}

export interface LeaderboardEntry {
    userId: string;
    walletAddress: string;
    rank: number;
    accuracy: number;
    roi: number;
    streak: number;
    totalTrades: number;
    period: 'daily' | 'weekly' | 'tournament';
    updatedAt: Date;
}

export interface Badge {
    id: string;
    userId: string;
    badgeType: string;
    tokenId: number;
    mintedAt: Date;
    metadataUri: string;
}

// API Request/Response types
export interface CreateMarketRequest {
    fixtureId: string;
    title: string;
    description: string;
    resolutionRules: string;
    marketType: Market['marketType'];
    outcomeCount: number;
    closeTime: string;
}

export interface TradeQuoteRequest {
    marketId: number;
    outcomeId: number;
    amount: string;
    tradeType: 'buy' | 'sell';
}

export interface TradeQuoteResponse {
    shares: string;
    price: string;
    fee: string;
    slippage: number;
    estimatedPnl?: string;
}

export interface MarketPriceData {
    marketId: number;
    yesPrice: string;
    noPrice: string;
    volume24h: string;
    liquidity: {
        yes: string;
        no: string;
    };
    timestamp: Date;
}
