'use client';

import { BottomNav } from "@/components/BottomNav";
import { useState } from "react";
import { PremiumPassModal } from "@/components/PremiumPassModal";

export default function ProfilePage() {
    const [showPremiumModal, setShowPremiumModal] = useState(false);
    const isPremium = false; // TODO: Check user's premium status from backend

    return (
        <div className="min-h-screen pb-20">
            <header className="sticky top-0 z-40 bg-neutral-900/95 backdrop-blur-sm border-b border-neutral-800">
                <div className="max-w-7xl mx-auto px-4 py-4">
                    <h1 className="text-xl font-bold">Profile</h1>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
                {/* Wallet Connection */}
                <div className="bg-neutral-800 rounded-xl p-6 text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-neutral-700 rounded-full mb-4">
                        <span className="text-3xl">👤</span>
                    </div>
                    <h2 className="text-lg font-semibold mb-2">Connect Wallet</h2>
                    <p className="text-neutral-400 text-sm mb-4">
                        Connect your wallet to view your profile, positions, and badges
                    </p>
                    <button className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 rounded-lg font-medium transition-colors">
                        Connect with MiniKit
                    </button>
                </div>

                {/* Premium Upgrade Card */}
                {!isPremium && (
                    <div className="bg-gradient-to-br from-emerald-600/20 to-teal-600/20 border-2 border-emerald-600/40 rounded-xl p-6">
                        <div className="flex items-start gap-4">
                            <div className="flex-shrink-0">
                                <div className="w-12 h-12 bg-gradient-to-br from-emerald-600 to-teal-600 rounded-lg flex items-center justify-center">
                                    <span className="text-2xl">⭐</span>
                                </div>
                            </div>
                            <div className="flex-1">
                                <h3 className="font-bold text-white mb-1">Upgrade to BaseCup Pro</h3>
                                <p className="text-sm text-emerald-100 mb-3">
                                    Get advanced analytics, custom alerts, and create private leagues
                                </p>
                                <div className="flex items-center gap-4">
                                    <button
                                        onClick={() => setShowPremiumModal(true)}
                                        className="px-4 py-2 bg-white text-emerald-700 hover:bg-emerald-50 rounded-lg font-semibold text-sm transition-colors"
                                    >
                                        View Plans
                                    </button>
                                    <span className="text-sm text-emerald-200">
                                        From $9.99/month
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Stats Preview (locked for non-connected) */}
                <div className="grid grid-cols-3 gap-4">
                    {[
                        { label: 'Accuracy', value: '--', icon: '🎯' },
                        { label: 'Best Streak', value: '--', icon: '🔥' },
                        { label: 'ROI', value: '--', icon: '📈' },
                    ].map((stat) => (
                        <div key={stat.label} className="bg-neutral-800 rounded-lg p-4 text-center">
                            <div className="text-2xl mb-1">{stat.icon}</div>
                            <div className="text-2xl font-bold text-neutral-500">{stat.value}</div>
                            <div className="text-xs text-neutral-400 mt-1">{stat.label}</div>
                        </div>
                    ))}
                </div>

                {/* Badges Section */}
                <div className="bg-neutral-800 rounded-xl p-6">
                    <h3 className="font-semibold mb-4">🎖️ Badges</h3>
                    <div className="text-center py-8 text-neutral-500">
                        <p className="text-sm">Connect wallet to view your badges</p>
                    </div>
                </div>

                {/* Settings */}
                <div className="bg-neutral-800 rounded-xl divide-y divide-neutral-700">
                    <button className="w-full px-6 py-4 text-left hover:bg-neutral-750 transition-colors flex items-center justify-between">
                        <span>Notifications</span>
                        <span className="text-neutral-400">→</span>
                    </button>
                    <button className="w-full px-6 py-4 text-left hover:bg-neutral-750 transition-colors flex items-center justify-between">
                        <span>Privacy & Security</span>
                        <span className="text-neutral-400">→</span>
                    </button>
                    <button className="w-full px-6 py-4 text-left hover:bg-neutral-750 transition-colors flex items-center justify-between">
                        <span>Help & Support</span>
                        <span className="text-neutral-400">→</span>
                    </button>
                </div>
            </main>

            <BottomNav />

            {/* Premium Modal */}
            <PremiumPassModal
                isOpen={showPremiumModal}
                onClose={() => setShowPremiumModal(false)}
            />
        </div>
    );
}
