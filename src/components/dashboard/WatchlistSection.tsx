"use client";

import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Star, TrendingUp, TrendingDown, GitCompare, X } from "lucide-react";
import { cn } from "@/lib/utils";

const fetcher = (url: string) => fetch(url).then(r => r.json());

interface WatchlistSectionProps {
    watchlist: string[];
    onRemove: (symbol: string) => void;
    compareSymbols: string[];
    onToggleCompare: (symbol: string) => void;
}

interface StockQuote {
    symbol: string;
    price: number;
    changePercent: number;
    error?: string;
}

export function WatchlistSection({ watchlist, onRemove, compareSymbols, onToggleCompare }: WatchlistSectionProps) {
    const router = useRouter();
    const symbolQuery = watchlist.join(",");
    const { data: quotes } = useSWR<StockQuote[]>(
        symbolQuery ? `/api/stocks?symbols=${symbolQuery}` : null,
        fetcher,
        { refreshInterval: 30000 }
    );

    if (watchlist.length === 0) {
        return (
            <div className="rounded-xl border border-dashed border-border bg-card/50 p-8 text-center">
                <Star className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
                <p className="text-sm font-medium text-muted-foreground">Your watchlist is empty</p>
                <p className="text-xs text-muted-foreground mt-1">Click the ⭐ icon on any stock to add it here</p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                {watchlist.map(symbol => {
                    const quote = quotes?.find(q => q.symbol === symbol);
                    const isPositive = (quote?.changePercent ?? 0) >= 0;
                    const isSelected = compareSymbols.includes(symbol);

                    return (
                        <div
                            key={symbol}
                            onClick={() => router.push(`/stock/${symbol}`)}
                            className={cn(
                                "relative group rounded-xl border bg-card p-4 shadow-sm transition-all cursor-pointer hover:shadow-md hover:border-primary/30",
                                isSelected && "ring-2 ring-primary border-primary"
                            )}
                        >
                            {/* Remove from watchlist */}
                            <button
                                onClick={e => { e.stopPropagation(); onRemove(symbol); }}
                                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 rounded text-muted-foreground hover:text-destructive transition-all z-10"
                                title="Remove from watchlist"
                            >
                                <X className="h-3 w-3" />
                            </button>

                            {/* Compare toggle */}
                            <button
                                onClick={e => { e.stopPropagation(); onToggleCompare(symbol); }}
                                className={cn(
                                    "absolute bottom-2 right-2 p-1 rounded transition-colors z-10",
                                    isSelected ? "text-primary" : "opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-primary"
                                )}
                                title="Add to comparison"
                            >
                                <GitCompare className="h-3 w-3" />
                            </button>

                            <p className="font-bold text-sm uppercase tracking-wider">{symbol}</p>
                            {quote && !quote.error ? (
                                <>
                                    <p className="text-lg font-extrabold mt-1">${quote.price?.toFixed(2)}</p>
                                    <div className={cn("flex items-center gap-1 text-xs font-semibold mt-1", isPositive ? "text-emerald-500" : "text-rose-500")}>
                                        {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                        {isPositive ? "+" : ""}{quote.changePercent?.toFixed(2)}%
                                    </div>
                                </>
                            ) : (
                                <p className="text-xs text-muted-foreground mt-1">Loading...</p>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
