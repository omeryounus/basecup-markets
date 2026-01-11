import { BottomNav } from "@/components/BottomNav";

export default function PortfolioPage() {
    return (
        <div className="min-h-screen pb-20">
            <header className="sticky top-0 z-40 bg-neutral-900/95 backdrop-blur-sm border-b border-neutral-800">
                <div className="max-w-7xl mx-auto px-4 py-4">
                    <h1 className="text-xl font-bold">💼 Portfolio</h1>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 py-6">
                <div className="text-center py-20 text-neutral-400">
                    <p>No positions yet</p>
                    <p className="text-sm mt-2">Start trading to build your portfolio</p>
                </div>
            </main>

            <BottomNav />
        </div>
    );
}
