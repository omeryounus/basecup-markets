'use client';

import { useEffect, useState } from 'react';
import { BottomNav } from "@/components/BottomNav";
import { api, type LeaderboardEntry } from '@/lib/api';

export default function LeaguesPage() {
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [period, setPeriod] = useState<'daily' | 'weekly' | 'tournament'>('weekly');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLeaderboard = async () => {
            try {
                setLoading(true);
                const data = await api.getLeaderboard(period, 100);
                setLeaderboard(data.leaderboard);
            } catch (error) {
                console.error('Failed to fetch leaderboard:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchLeaderboard();
    }, [period]);

    return (
        <div className="min-h-screen pb-20">
            <header className="sticky top-0 z-40 bg-neutral-900/95 backdrop-blur-sm border-b border-neutral-800">
                <div className="max-w-7xl mx-auto px-4 py-4">
                    <h1 className="text-xl font-bold">🏆 Leaderboard</h1>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-4 py-6">
                {/* Period Selector */}
                <div className="flex gap-2 mb-6">
                    {[
                        { label: 'Daily', value: 'daily' as const },
                        { label: 'Weekly', value: 'weekly' as const },
                        { label: 'Tournament', value: 'tournament' as const },
                    ].map((p) => (
                        <button
                            key={p.value}
                            onClick={() => setPeriod(p.value)}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${period === p.value
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                                }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>

                {/* Leaderboard */}
                {loading ? (
                    <div className="space-y-2">
                        {[1, 2, 3, 4, 5].map((i) => (
                            <div key={i} className="bg-neutral-800 rounded-lg p-4 h-16 animate-pulse" />
                        ))}
                    </div>
                ) : leaderboard.length > 0 ? (
                    <div className="space-y-2">
                        {leaderboard.map((entry) => (
                            <div
                                key={entry.userId}
                                className="bg-neutral-800 hover:bg-neutral-750 rounded-lg p-4 transition-colors"
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div
                                            className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${entry.rank === 1
                                                    ? 'bg-yellow-600 text-yellow-100'
                                                    : entry.rank === 2
                                                        ? 'bg-gray-400 text-gray-900'
                                                        : entry.rank === 3
                                                            ? 'bg-orange-700 text-orange-100'
                                                            : 'bg-neutral-700 text-neutral-300'
                                                }`}
                                        >
                                            #{entry.rank}
                                        </div>
                                        <div>
                                            <div className="font-medium text-white">
                                                {entry.walletAddress.slice(0, 6)}...{entry.walletAddress.slice(-4)}
                                            </div>
                                            <div className="text-xs text-neutral-400">
                                                {entry.totalTrades} trades
                                            </div>
                                        </div>
                                    </div>

                                    <div className="text-right">
                                        <div className="flex gap-3">
                                            <div>
                                                <div className="text-xs text-neutral-400">ROI</div>
                                                <div className={`font-semibold ${entry.roi >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                                    {entry.roi >= 0 ? '+' : ''}{entry.roi.toFixed(2)}%
                                                </div>
                                            </div>
                                            <div>
                                                <div className="text-xs text-neutral-400">Accuracy</div>
                                                <div className="font-semibold text-white">
                                                    {entry.accuracy.toFixed(1)}%
                                                </div>
                                            </div>
                                            {entry.streak > 0 && (
                                                <div>
                                                    <div className="text-xs text-neutral-400">Streak</div>
                                                    <div className="font-semibold text-orange-400">
                                                        🔥 {entry.streak}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-20 text-neutral-400">
                        <p>No rankings yet</p>
                        <p className="text-sm mt-2">Start trading to appear on the leaderboard</p>
                    </div>
                )}
            </main>

            <BottomNav />
        </div>
    );
}
