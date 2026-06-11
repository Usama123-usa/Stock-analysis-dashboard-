"use client";

import { useState } from "react";
import { Search, Plus, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

interface StockSearchProps {
    onAdd?: (symbol: string) => void;
}

export function StockSearch({ onAdd }: StockSearchProps) {
    const [query, setQuery] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (query.trim() && !isSubmitting) {
            setIsSubmitting(true);
            const symbol = query.trim().toUpperCase();
            try {
                if (onAdd) {
                    onAdd(symbol);
                } else {
                    await router.push(`/stock/${symbol}`);
                }
            } finally {
                setIsSubmitting(false);
                setQuery("");
            }
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex w-full items-center gap-2 max-w-sm mb-6">
            <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                    type="text"
                    id="stock-symbol"
                    name="stock-symbol"
                    placeholder="Search Symbol (e.g. MSFT)"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="w-full flex h-10 rounded-md border border-input bg-background px-9 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
            </div>
            <button
                type="submit"
                disabled={isSubmitting || !query.trim()}
                className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2"
            >
                {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                    <Plus className="h-4 w-4 mr-2" />
                )}
                {isSubmitting ? "Adding..." : "Add"}
            </button>
        </form>
    );
}
