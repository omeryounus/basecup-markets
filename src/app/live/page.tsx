import { BottomNav } from "@/components/BottomNav";

export default function LivePage() {
    return (
        <div className="min-h-screen pb-20">
            <header className="sticky top-0 z-40 bg-neutral-900/95 backdrop-blur-sm border-b border-neutral-800">
                <div className="max-w-7xl mx-auto px-4 py-4">
                    <h1 className="text-xl font-bold">🔥 Live Matches</h1>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 py-6">
                <div className="text-center py-20 text-neutral-400">
                    <p>No live matches at the moment</p>
                    <p className="text-sm mt-2">Check back during World Cup 2026</p>
                </div>
            </main>

            <BottomNav />
        </div>
    );
}
