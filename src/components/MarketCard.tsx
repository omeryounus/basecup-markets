'use client';

import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { useEffect, useState } from 'react';
import { api, type Market, type MarketPrice } from '@/lib/api';

interface MarketCardProps {
    market: Market;
}

export function MarketCard({ market }: MarketCardProps) {
    const [prices, setPrices] = useState<MarketPrice | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchPrices = async () => {
            try {
                const data = await api.getMarketPrices(market.id);
                setPrices(data);
            } catch (error) {
                console.error('Failed to fetch prices:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchPrices();

        // Refresh prices every 10 seconds
        const interval = setInterval(fetchPrices, 10000);
        return () => clearInterval(interval);
    }, [market.id]);

    const formatPrice = (price: string) => {
        const num = Number(price) / 1e18;
        return num.toFixed(2);
    };

    const formatVolume = (volume: string) => {
        const num = Number(volume) / 1e18;
        if (num >= 1000) {
            return `${(num / 1000).toFixed(1)}k`;
        }
        return num.toFixed(0);
    };

    const closeTime = new Date(market.closeTime);
    const isClosed = closeTime < new Date();

    return (
        <Link href={`/market/${market.id}`}>
            <div className="bg-neutral-800 hover:bg-neutral-750 rounded-xl p-4 transition-colors border border-neutral-700 hover:border-neutral-600">
                {/* Header */}
                <div className="mb-3">
                    <h3 className="font-semibold text-white mb-1 line-clamp-2">
                        {market.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-neutral-400">
                        <span>⏰</span>
                        {isClosed ? (
                            <span className="text-red-400">Closed</span>
                        ) : (
                            <span>
                                Closes {formatDistanceToNow(closeTime, { addSuffix: true })}
                            </span>
                        )}
                        {prices && (
                            <>
                                <span className="mx-1">•</span>
                                <span>📊 {formatVolume(prices.volume24h)} volume</span>
                            </>
                        )}
                    </div>
                </div>

                {/* Prices */}
                {loading ? (
                    <div className="flex gap-2">
                        <div className="flex-1 h-10 bg-neutral-700 animate-pulse rounded-lg" />
                        <div className="flex-1 h-10 bg-neutral-700 animate-pulse rounded-lg" />
                    </div>
                ) : prices ? (
                    <div className="flex gap-2">
                        <div className="flex-1 bg-emerald-600/20 border border-emerald-600/30 rounded-lg p-2">
                            <div className="text-xs text-emerald-300 mb-1">YES</div>
                            <div className="text-lg font-bold text-emerald-400">
                                {formatPrice(prices.yesPrice)}
                            </div>
                        </div>
                        <div className="flex-1 bg-red-600/20 border border-red-600/30 rounded-lg p-2">
                            <div className="text-xs text-red-300 mb-1">NO</div>
                            <div className="text-lg font-bold text-red-400">
                                {formatPrice(prices.noPrice)}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-sm text-neutral-500 text-center py-2">
                        Prices unavailable
                    </div>
                )}

                {/* Resolution badge */}
                {market.isResolved && (
                    <div className="mt-3 inline-flex items-center gap-1 px-2 py-1 bg-blue-600/20 border border-blue-600/30 rounded text-xs text-blue-300">
                        <span>✓</span>
                        <span>Resolved: {market.resolvedOutcome === 1 ? 'YES' : 'NO'}</span>
                    </div>
                )}
            </div>
        </Link>
    );
}
