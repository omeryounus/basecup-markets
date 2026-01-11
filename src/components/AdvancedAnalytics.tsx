'use client';

interface AdvancedAnalyticsProps {
    marketId: number;
    isPremium?: boolean;
}

export function AdvancedAnalytics({ marketId, isPremium = false }: AdvancedAnalyticsProps) {
    if (!isPremium) {
        return (
            <div className="bg-neutral-800 rounded-xl p-6 relative overflow-hidden">
                <div className="absolute inset-0 backdrop-blur-sm bg-neutral-900/60 z-10 flex items-center justify-center">
                    <div className="text-center px-6">
                        <div className="inline-flex items-center justify-center w-12 h-12 bg-emerald-600/20 rounded-full mb-3">
                            <span className="text-2xl">🔒</span>
                        </div>
                        <h4 className="font-semibold text-white mb-1">Premium Feature</h4>
                        <p className="text-sm text-neutral-400">
                            Upgrade to BaseCup Pro to access advanced analytics
                        </p>
                    </div>
                </div>

                {/* Preview (blurred) */}
                <div className="blur-sm pointer-events-none">
                    <h3 className="font-semibold mb-4">📊 Advanced Analytics</h3>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                        <div className="bg-neutral-700 rounded-lg p-3">
                            <div className="text-xs text-neutral-400 mb-1">Win Probability</div>
                            <div className="text-2xl font-bold">68%</div>
                        </div>
                        <div className="bg-neutral-700 rounded-lg p-3">
                            <div className="text-xs text-neutral-400 mb-1">Sharp Money</div>
                            <div className="text-2xl font-bold">YES</div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Premium content - real analytics
    return (
        <div className="bg-neutral-800 rounded-xl p-6">
            <h3 className="font-semibold mb-4">📊 Advanced Analytics</h3>

            {/* Key Metrics */}
            <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-neutral-700 rounded-lg p-3">
                    <div className="text-xs text-neutral-400 mb-1">Win Probability Model</div>
                    <div className="text-2xl font-bold text-emerald-400">68.2%</div>
                    <div className="text-xs text-neutral-500 mt-1">YES outcome</div>
                </div>
                <div className="bg-neutral-700 rounded-lg p-3">
                    <div className="text-xs text-neutral-400 mb-1">Sharp Money Flow</div>
                    <div className="text-2xl font-bold text-blue-400">YES</div>
                    <div className="text-xs text-neutral-500 mt-1">+$12.4k last 24h</div>
                </div>
                <div className="bg-neutral-700 rounded-lg p-3">
                    <div className="text-xs text-neutral-400 mb-1">Implied Volatility</div>
                    <div className="text-2xl font-bold text-orange-400">14.8%</div>
                    <div className="text-xs text-neutral-500 mt-1">Moderate</div>
                </div>
                <div className="bg-neutral-700 rounded-lg p-3">
                    <div className="text-xs text-neutral-400 mb-1">Market Depth</div>
                    <div className="text-2xl font-bold text-purple-400">High</div>
                    <div className="text-xs text-neutral-500 mt-1">$45k liquidity</div>
                </div>
            </div>

            {/* Line Movement */}
            <div className="mb-6">
                <h4 className="text-sm font-medium text-neutral-400 mb-2">📈 Price Movement (24h)</h4>
                <div className="bg-neutral-700 rounded-lg p-4">
                    <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-neutral-400">Opening</span>
                        <span className="font-medium">0.52</span>
                    </div>
                    <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-neutral-400">Current</span>
                        <span className="font-medium text-emerald-400">0.58 (+11.5%)</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-neutral-400">Peak</span>
                        <span className="font-medium">0.61</span>
                    </div>
                </div>
            </div>

            {/* Trading Insights */}
            <div>
                <h4 className="text-sm font-medium text-neutral-400 mb-2">💡 Insights</h4>
                <div className="space-y-2">
                    {[
                        { type: 'bullish', text: 'Large YES positions from high-accuracy traders' },
                        { type: 'info', text: 'Volume spike in last 6 hours (+42%)' },
                        { type: 'warning', text: 'Public sentiment leans NO (Reddit, Twitter)' },
                    ].map((insight, i) => (
                        <div
                            key={i}
                            className={`flex items-start gap-2 text-xs p-2 rounded ${insight.type === 'bullish'
                                    ? 'bg-emerald-600/10 text-emerald-300'
                                    : insight.type === 'warning'
                                        ? 'bg-orange-600/10 text-orange-300'
                                        : 'bg-blue-600/10 text-blue-300'
                                }`}
                        >
                            <span>
                                {insight.type === 'bullish' ? '📈' : insight.type === 'warning' ? '⚠️' : 'ℹ️'}
                            </span>
                            <span>{insight.text}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
