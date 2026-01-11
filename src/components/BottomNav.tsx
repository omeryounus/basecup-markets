'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
    ChartBarIcon,
    FireIcon,
    WalletIcon,
    TrophyIcon,
    UserCircleIcon
} from '@heroicons/react/24/outline';
import {
    ChartBarIcon as ChartBarSolidIcon,
    FireIcon as FireSolidIcon,
    WalletIcon as WalletSolidIcon,
    TrophyIcon as TrophySolidIcon,
    UserCircleIcon as UserCircleSolidIcon
} from '@heroicons/react/24/solid';

const navItems = [
    { name: 'Markets', href: '/', icon: ChartBarIcon, activeIcon: ChartBarSolidIcon },
    { name: 'Live', href: '/live', icon: FireIcon, activeIcon: FireSolidIcon },
    { name: 'Portfolio', href: '/portfolio', icon: WalletIcon, activeIcon: WalletSolidIcon },
    { name: 'Leagues', href: '/leagues', icon: TrophyIcon, activeIcon: TrophySolidIcon },
    { name: 'Profile', href: '/profile', icon: UserCircleIcon, activeIcon: UserCircleSolidIcon },
];

export function BottomNav() {
    const pathname = usePathname();

    return (
        <nav className="fixed bottom-0 left-0 right-0 bg-neutral-900 border-t border-neutral-800 z-50">
            <div className="max-w-7xl mx-auto px-2">
                <div className="flex justify-around items-center h-16">
                    {navItems.map((item) => {
                        const isActive = pathname === item.href;
                        const Icon = isActive ? item.activeIcon : item.icon;

                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                className={`flex flex-col items-center justify-center flex-1 h-full transition-colors ${isActive
                                        ? 'text-emerald-400'
                                        : 'text-neutral-400 hover:text-neutral-200'
                                    }`}
                            >
                                <Icon className="h-6 w-6" />
                                <span className="text-xs mt-1 font-medium">{item.name}</span>
                            </Link>
                        );
                    })}
                </div>
            </div>
        </nav>
    );
}
