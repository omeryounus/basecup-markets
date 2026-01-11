'use client';

import { useState } from 'react';
import { XCircleIcon } from '@heroicons/react/24/outline';

interface PremiumPassModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function PremiumPassModal({ isOpen, onClose }: PremiumPassModalProps) {
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleSubscribe = async () => {
        setLoading(true);

        // TODO: Integrate actual x402 payment
        // For now, just simulate the flow
        try {
            // This would be replaced with actual x402 payment SDK
            console.log('Initiating x402 payment for Premium Pass...');

            // Simulate payment processing
            await new Promise(resolve => setTimeout(resolve, 2000));

            alert('Premium Pass activated! (Demo mode - integrate x402 for production)');
            onClose();
        } catch (error) {
            console.error('Payment failed:', error);
            alert('Payment failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="bg-neutral-900 rounded-2xl max-w-md w-full shadow-2xl border border-neutral-800 overflow-hidden">
                {/* Header */}
                <div className="relative bg-gradient-to-br from-emerald-600 to-teal-600 p-6 pb-8">
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"
                    >
                        <XCircleIcon className="w-6 h-6" />
                    </button>

                    <div className="text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-4">
                            <span className="text-3xl">⭐</span>
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-2">BaseCup Pro</h2>
                        <p className="text-emerald-100 text-sm">Unlock advanced features and analytics</p>
                    </div>
                </div>

                {/* Pricing */}
                <div className="px-6 py-4 bg-neutral-800/50 border-y border-neutral-700">
                    <div className="flex items-baseline justify-center gap-2">
                        <span className="text-4xl font-bold text-white">$9.99</span>
                        <span className="text-neutral-400">/month</span>
                    </div>
                    <p className="text-center text-xs text-neutral-500 mt-1">Paid with USDC via x402</p>
                </div>

                {/* Features */}
                <div className="p-6 space-y-4">
                    <h3 className="font-semibold text-white mb-3">Premium Features:</h3>

                    {[
                        {
                            icon: '📊',
                            title: 'Advanced Analytics',
                            description: 'Win probability models, line movement history, market depth',
                        },
                        {
                            icon: '🔔',
                            title: 'Custom Alerts',
                            description: 'Price thresholds, favorite teams, pre-match notifications',
                        },
                        {
                            icon: '🏆',
                            title: 'Private Leagues',
                            description: 'Create unlimited private competitions with friends',
                        },
                        {
                            icon: '🎯',
                            title: 'Pro Trading Tools',
                            description: 'Multi-market positions, portfolio analytics, export data',
                        },
                        {
                            icon: '✨',
                            title: 'Ad-Free Experience',
                            description: 'Clean interface without sponsored content',
                        },
                        {
                            icon: '🎖️',
                            title: 'Exclusive Badges',
                            description: 'Premium-only achievement NFTs and leaderboard tier',
                        },
                    ].map((feature, index) => (
                        <div key={index} className="flex items-start gap-3">
                            <span className="text-2xl flex-shrink-0">{feature.icon}</span>
                            <div>
                                <div className="font-medium text-white text-sm">{feature.title}</div>
                                <div className="text-xs text-neutral-400 mt-0.5">{feature.description}</div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* CTA */}
                <div className="p-6 pt-4 border-t border-neutral-800">
                    <button
                        onClick={handleSubscribe}
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:from-neutral-700 disabled:to-neutral-700 text-white font-semibold py-3 rounded-lg transition-all shadow-lg disabled:cursor-not-allowed"
                    >
                        {loading ? (
                            <span className="flex items-center justify-center gap-2">
                                <span className="animate-spin">⏳</span>
                                Processing...
                            </span>
                        ) : (
                            'Subscribe with x402'
                        )}
                    </button>

                    <p className="text-xs text-center text-neutral-500 mt-3">
                        Cancel anytime • Automatic renewal • No commitment
                    </p>
                </div>
            </div>
        </div>
    );
}
