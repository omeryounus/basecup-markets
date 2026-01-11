'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BottomNav } from '@/components/BottomNav';
import { api, type Market, type MarketPrice, type TradeQuote } from '@/lib/api';
import { formatDistanceToNow } from 'date-fns';

export default function MarketDetailPage() {
    const params = useParams();
    const router = useRouter();
    const marketId = parseInt(params.id as string);

    const [market, setMarket] = useState<Market | null>(null);
    const [prices, setPrices] = useState<MarketPrice | null>(null);
    const [loading, setLoading] = useState(true);

    // Trade ticket state
    const [tradeType, setTradeType] = useState<'buy' | 'sell'>('buy');
    const [selectedOutcome, setSelectedOutcome] = useState<0 | 1>(1); // 1 = YES
    const [amount, setAmount] = useState('100');
    const [quote, setQuote] = useState<TradeQuote | null>(null);
    const [quoteLoading, setQuoteLoading] = useState(false);

    useEffect(() => {
        const fetchMarket = async () => {
            try {
                const [marketData, priceData] = await Promise.all([
                    api.getMarket(marketId),
                    api.getMarketPrices(marketId),
                ]);
                setMarket(marketData.market);
                setPrices(priceData);
            } catch (error) {
                console.error('Failed to fetch market:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchMarket();

        // Refresh prices every 10 seconds
        const interval = setInterval(async () => {
            try {
                const priceData = await api.getMarketPrices(marketId);
                setPrices(priceData);
            } catch (error) {
                console.error('Failed to refresh prices:', error);
            }
        }, 10000);

        return () => clearInterval(interval);
    }, [marketId]);

    useEffect(() => {
        if (!amount || parseFloat(amount) <= 0) {
            setQuote(null);
            return;
        }

        const fetchQuote = async () => {
            setQuoteLoading(true);
            try {
                const amountWei = (BigInt(Math.floor(parseFloat(amount) * 100)) * BigInt(1e18) / 100n).toString();
                const quoteData = await api.getTradeQuote(
                    marketId,
                    selectedOutcome,
                    amountWei,
                    tradeType
                );
                setQuote(quoteData);
            } catch (error) {
                console.error('Failed to fetch quote:', error);
                setQuote(null);
            } finally {
                setQuoteLoading(false);
            }
        };

        const debounceTimer = setTimeout(fetchQuote, 500);
        return () => clearTimeout(debounceTimer);
    }, [marketId, selectedOutcome, amount, tradeType]);

    const formatPrice = (price: string) => {
        return (Number(price) / 1e18).toFixed(2);
    };

    const formatShares = (shares: string) => {
        return (Number(shares) / 1e18).toFixed(2);
    };

    if (loading) {
        return (
            <div className="min-h-screen pb-20 flex items-center justify-center">
                <div className="text-neutral-400">Loading market...</div>
            </div>
        );
    }

    if (!market || !prices) {
        return (
            <div className="min-h-screen pb-20 flex items-center justify-center">
                <div className="text-center">
                    <div className="text-xl font-bold mb-2">Market not found</div>
                    <button
                        onClick={() => router.push('/')}
                        className="text-emerald-400 hover:text-emerald-300"
                    >
                        ← Back to markets
                    </button>
                </div>
            </div>
        );
    }

    const closeTime = new Date(market.closeTime);
    const isClosed = closeTime < new Date() || market.isResolved;

    return (
        <div className="min-h-screen pb-20">
            {/* Header */}
            <header className="sticky top-0 z-40 bg-neutral-900/95 backdrop-blur-sm border-b border-neutral-800">
                <div className="max-w-7xl mx-auto px-4 py-4">
                    <button
                        onClick={() => router.push('/')}
                        className="flex items-center gap-2 text-neutral-400 hover:text-white transition-colors"
                    >
                        <span>←</span>
                        <span>Back to Markets</span>
                    </button>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-4 py-6">
                {/* Market Title */}
                <div className="mb-6">
                    <h1 className="text-2xl font-bold mb-2">{market.title}</h1>
                    <p className="text-neutral-400 text-sm">{market.description}</p>
                    <div className="flex items-center gap-3 mt-3 text-sm">
                        {market.isResolved ? (
                            <span className="px-3 py-1 bg-blue-600/20 border border-blue-600/30 rounded-full text-blue-300">
                                ✓ Resolved: {market.resolvedOutcome === 1 ? 'YES' : 'NO'}
                            </span>
                        ) : isClosed ? (
                            <span className="px-3 py-1 bg-red-600/20 border border-red-600/30 rounded-full text-red-300">
                                Closed
                            </span>
                        ) : (
                            <span className="text-neutral-400">
                                ⏰ Closes {formatDistanceToNow(closeTime, { addSuffix: true })}
                            </span>
                        )}
                    </div>
                </div>

                {/* Current Prices */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-emerald-600/20 border-2 border-emerald-600/40 rounded-xl p-4">
                        <div className="text-sm text-emerald-300 mb-1">YES</div>
                        <div className="text-3xl font-bold text-emerald-400">
                            {formatPrice(prices.yesPrice)}
                        </div>
                        <div className="text-xs text-emerald-300/60 mt-1">
                            Liquidity: {formatShares(prices.liquidity.yes)}
                        </div>
                    </div>
                    <div className="bg-red-600/20 border-2 border-red-600/40 rounded-xl p-4">
                        <div className="text-sm text-red-300 mb-1">NO</div>
                        <div className="text-3xl font-bold text-red-400">
                            {formatPrice(prices.noPrice)}
                        </div>
                        <div className="text-xs text-red-300/60 mt-1">
                            Liquidity: {formatShares(prices.liquidity.no)}
                        </div>
                    </div>
                </div>

                {/* Resolution Rules */}
                <div className="bg-neutral-800 rounded-xl p-4 mb-6">
                    <h3 className="font-semibold mb-2">📋 Resolution Rules</h3>
                    <p className="text-sm text-neutral-300">{market.resolutionRules}</p>
                </div>

                {/* Trade Ticket */}
                {!isClosed && (
                    <div className="bg-neutral-800 rounded-xl p-6 sticky bottom-20 shadow-xl border border-neutral-700">
                        <h3 className="font-semibold mb-4">Place Trade</h3>

                        {/* Buy/Sell Toggle */}
                        <div className="flex gap-2 mb-4">
                            <button
                                onClick={() => setTradeType('buy')}
                                className={`flex-1 py-2 rounded-lg font-medium transition-colors ${tradeType === 'buy'
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-neutral-700 text-neutral-300 hover:bg-neutral-600'
                                    }`}
                            >
                                Buy
                            </button>
                            <button
                                onClick={() => setTradeType('sell')}
                                className={`flex-1 py-2 rounded-lg font-medium transition-colors ${tradeType === 'sell'
                                        ? 'bg-red-600 text-white'
                                        : 'bg-neutral-700 text-neutral-300 hover:bg-neutral-600'
                                    }`}
                            >
                                Sell
                            </button>
                        </div>

                        {/* Outcome Selection */}
                        <div className="flex gap-2 mb-4">
                            <button
                                onClick={() => setSelectedOutcome(1)}
                                className={`flex-1 py-2 rounded-lg font-medium transition-colors ${selectedOutcome === 1
                                        ? 'bg-emerald-600/30 border-2 border-emerald-600 text-emerald-300'
                                        : 'bg-neutral-700 border-2 border-transparent text-neutral-300 hover:bg-neutral-600'
                                    }`}
                            >
                                YES
                            </button>
                            <button
                                onClick={() => setSelectedOutcome(0)}
                                className={`flex-1 py-2 rounded-lg font-medium transition-colors ${selectedOutcome === 0
                                        ? 'bg-red-600/30 border-2 border-red-600 text-red-300'
                                        : 'bg-neutral-700 border-2 border-transparent text-neutral-300 hover:bg-neutral-600'
                                    }`}
                            >
                                NO
                            </button>
                        </div>

                        {/* Amount Input */}
                        <div className="mb-4">
                            <label className="block text-sm text-neutral-400 mb-2">Amount (Play Credits)</label>
                            <input
                                type="number"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                className="w-full bg-neutral-700 border border-neutral-600 rounded-lg px-4 py-3 text-white focus:border-emerald-500 focus:outline-none"
                                placeholder="100"
                                min="0"
                                step="1"
                            />
                        </div>

                        {/* Quote Display */}
                        {quoteLoading ? (
                            <div className="bg-neutral-700 rounded-lg p-4 mb-4 animate-pulse">
                                <div className="h-4 bg-neutral-600 rounded mb-2" />
                                <div className="h-4 bg-neutral-600 rounded w-2/3" />
                            </div>
                        ) : quote ? (
                            <div className="bg-neutral-700 rounded-lg p-4 mb-4 text-sm space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-neutral-400">Shares:</span>
                                    <span className="font-medium">{formatShares(quote.shares)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-neutral-400">Avg Price:</span>
                                    <span className="font-medium">{formatPrice(quote.price)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-neutral-400">Fee (0.5%):</span>
                                    <span className="font-medium">{formatShares(quote.fee)}</span>
                                </div>
                                <div className="flex justify-between border-t border-neutral-600 pt-2 font-semibold">
                                    <span>Potential Payout:</span>
                                    <span className="text-emerald-400">{formatShares(quote.shares)}</span>
                                </div>
                            </div>
                        ) : null}

                        {/* Submit Button */}
                        <button
                            disabled={!quote || quoteLoading}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-neutral-700 disabled:text-neutral-500 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition-colors"
                        >
                            {quoteLoading ? 'Loading...' : `${tradeType === 'buy' ? 'Buy' : 'Sell'} ${selectedOutcome === 1 ? 'YES' : 'NO'}`}
                        </button>

                        <p className="text-xs text-neutral-500 text-center mt-3">
                            Connect your wallet to trade (coming soon)
                        </p>
                    </div>
                )}
            </main>

            <BottomNav />
        </div>
    );
}
