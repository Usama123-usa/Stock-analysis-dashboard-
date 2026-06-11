"use client";

import { useRouter } from "next/navigation";
import { memo, useCallback } from "react";
import { cn } from "@/lib/utils";
import { ArrowDownIcon, ArrowUpIcon, Star } from "lucide-react";
import { PredictionBadge } from "@/components/dashboard/PredictionBadge";

interface StockData {
    symbol: string;
    price: number;
    high: number;
    low: number;
    changePercent: number;
    error?: string;
}

interface StockTableProps {
    data: StockData[];
    watchlist?: string[];
    onWatchlistToggle?: (symbol: string) => void;
    sortConfig?: { key: 'price' | 'changePercent' | null; direction: 'asc' | 'desc' };
    onSort?: (key: 'price' | 'changePercent') => void;
}

// Memoized row for performance
const StockRow = memo(function StockRow({
    stock,
    isWatched,
    onToggle,
    onClick,
}: {
    stock: StockData;
    isWatched: boolean;
    onToggle: (symbol: string) => void;
    onClick: (symbol: string) => void;
}) {
    const handleToggle = useCallback((e: React.MouseEvent) => {
        e.stopPropagation();
        onToggle(stock.symbol);
    }, [stock.symbol, onToggle]);

    const handleClick = useCallback(() => {
        if (!stock.error) onClick(stock.symbol);
    }, [stock.symbol, stock.error, onClick]);

    return (
        <tr
            onClick={handleClick}
            className={cn(
                "border-b transition-colors hover:bg-muted/50 cursor-pointer",
                stock.error && "opacity-60"
            )}
        >
            {/* Watchlist Star */}
            <td className="p-4 align-middle w-10">
                <button
                    onClick={handleToggle}
                    className={cn(
                        "transition-colors hover:scale-110 active:scale-95",
                        isWatched ? "text-amber-400" : "text-muted-foreground/40 hover:text-amber-400"
                    )}
                    title={isWatched ? "Remove from watchlist" : "Add to watchlist"}
                >
                    <Star className="h-4 w-4" fill={isWatched ? "currentColor" : "none"} />
                </button>
            </td>
            <td className="p-4 align-middle font-bold uppercase">{stock.symbol}</td>
            <td className="p-4 align-middle text-right font-mono">
                {stock.error ? (
                    <span className="text-destructive text-xs italic">Error</span>
                ) : (
                    `$${stock.price?.toFixed(2)}`
                )}
            </td>
            <td className={cn(
                "p-4 align-middle text-right",
                (stock.changePercent ?? 0) >= 0 ? "text-emerald-500" : "text-rose-500"
            )}>
                <div className="flex items-center justify-end gap-1">
                    {(stock.changePercent ?? 0) >= 0
                        ? <ArrowUpIcon className="h-3 w-3" />
                        : <ArrowDownIcon className="h-3 w-3" />
                    }
                    {Math.abs(stock.changePercent || 0).toFixed(2)}%
                </div>
            </td>
            <td className="p-4 align-middle text-right">${stock.high?.toFixed(2) || '-'}</td>
            <td className="p-4 align-middle text-right">${stock.low?.toFixed(2) || '-'}</td>
            <td className="p-4 align-middle text-center" onClick={e => e.stopPropagation()}>
                <PredictionBadge symbol={stock.symbol} compact />
            </td>
        </tr>
    );
});

export function StockTable({ data, watchlist = [], onWatchlistToggle, sortConfig, onSort }: StockTableProps) {
    const router = useRouter();

    const handleWatchlistToggle = useCallback((symbol: string) => {
        onWatchlistToggle?.(symbol);
    }, [onWatchlistToggle]);

    const handleNavigate = useCallback((symbol: string) => {
        router.push(`/stock/${symbol}`);
    }, [router]);

    return (
        <div className="w-full overflow-auto rounded-lg border bg-card">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b bg-muted/50 transition-colors">
                        <th className="h-12 px-4 text-left w-10" />
                        <th className="h-12 px-4 text-left font-medium text-muted-foreground">Symbol</th>
                        <th
                            className="h-12 px-4 text-right font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors group"
                            onClick={() => onSort?.('price')}
                        >
                            <div className="flex items-center justify-end gap-1">
                                Price
                                <div className="w-4 flex items-center justify-center">
                                    {sortConfig?.key === 'price' ? (
                                        sortConfig.direction === 'asc' ? <ArrowUpIcon className="h-3 w-3" /> : <ArrowDownIcon className="h-3 w-3" />
                                    ) : (
                                        <ArrowUpIcon className="h-3 w-3 opacity-0 group-hover:opacity-30" />
                                    )}
                                </div>
                            </div>
                        </th>
                        <th
                            className="h-12 px-4 text-right font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors group"
                            onClick={() => onSort?.('changePercent')}
                        >
                            <div className="flex items-center justify-end gap-1">
                                Change %
                                <div className="w-4 flex items-center justify-center">
                                    {sortConfig?.key === 'changePercent' ? (
                                        sortConfig.direction === 'asc' ? <ArrowUpIcon className="h-3 w-3" /> : <ArrowDownIcon className="h-3 w-3" />
                                    ) : (
                                        <ArrowUpIcon className="h-3 w-3 opacity-0 group-hover:opacity-30" />
                                    )}
                                </div>
                            </div>
                        </th>
                        <th className="h-12 px-4 text-right font-medium text-muted-foreground">High</th>
                        <th className="h-12 px-4 text-right font-medium text-muted-foreground">Low</th>
                        <th className="h-12 px-4 text-center font-medium text-muted-foreground">Prediction</th>
                    </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                    {data.map(stock => (
                        <StockRow
                            key={stock.symbol}
                            stock={stock}
                            isWatched={watchlist.includes(stock.symbol)}
                            onToggle={handleWatchlistToggle}
                            onClick={handleNavigate}
                        />
                    ))}
                </tbody>
            </table>
        </div>
    );
}
