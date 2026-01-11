'use client';

import { useEffect, useState } from 'react';
import { BottomNav } from "@/components/BottomNav";
import { MarketCard } from "@/components/MarketCard";
import { api, type Market } from '@/lib/api';

export default function Home() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [filter, setFilter] = useState<'today' | 'tomorrow' | undefined>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMarkets = async () => {
      try {
        setLoading(true);
        const data = await api.getMarkets(filter);
        setMarkets(data.markets);
      } catch (error) {
        console.error('Failed to fetch markets:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMarkets();
  }, [filter]);

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-neutral-900/95 backdrop-blur-sm border-b border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">
                BaseCup
              </h1>
              <p className="text-xs text-neutral-400">World Cup 2026</p>
            </div>

            <button className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 rounded-lg text-sm font-semibold transition-colors">
              Connect Wallet
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {/* Filters */}
        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2">
          {[
            { label: 'All', value: undefined },
            { label: 'Today', value: 'today' as const },
            { label: 'Tomorrow', value: 'tomorrow' as const },
          ].map((f) => (
            <button
              key={f.label}
              onClick={() => setFilter(f.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${filter === f.value
                  ? 'bg-emerald-600 text-white'
                  : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Markets Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-neutral-800 rounded-xl p-4 h-40 animate-pulse" />
            ))}
          </div>
        ) : markets.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {markets.map((market) => (
              <MarketCard key={market.id} market={market} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-600/20 rounded-full mb-4">
              <svg className="w-8 h-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold mb-2">No Markets Yet</h2>
            <p className="text-neutral-400 max-w-md mx-auto mb-6">
              Markets will be created closer to World Cup 2026 (June 11 - July 19, 2026)
            </p>
            <div className="mt-8 p-6 bg-neutral-800/50 rounded-xl max-w-lg mx-auto text-left">
              <h3 className="font-semibold mb-3 text-emerald-400">What to expect:</h3>
              <ul className="space-y-2 text-sm text-neutral-300">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400">⚽</span>
                  <span>Predict match winners, scores, and tournament outcomes</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400">🏆</span>
                  <span>Compete in leagues and climb global leaderboards</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400">🎖️</span>
                  <span>Earn badges and rewards for your predictions</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-400">📊</span>
                  <span>Track your portfolio and prediction accuracy</span>
                </li>
              </ul>
            </div>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
