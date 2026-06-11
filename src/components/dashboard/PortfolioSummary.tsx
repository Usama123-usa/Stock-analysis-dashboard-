"use client";

import { useState, useMemo } from "react";
import { usePortfolio, PortfolioEntry } from "@/hooks/usePortfolio";
import { Briefcase, TrendingUp, TrendingDown, Plus, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

interface PortfolioSummaryProps {
    // Live prices keyed by symbol
    prices: Record<string, { price: number; changePercent: number }>;
}

export function PortfolioSummary({ prices }: PortfolioSummaryProps) {
    const { portfolio, removePosition, updateShares, addPosition } = usePortfolio();
    const [isExpanded, setIsExpanded] = useState(true);
    const [newSymbol, setNewSymbol] = useState("");
    const [newShares, setNewShares] = useState("");
    const [newAvgPrice, setNewAvgPrice] = useState("");

    const summary = useMemo(() => {
        let totalValue = 0;
        let totalDailyPL = 0;
        let totalCostBasis = 0;

        portfolio.forEach(entry => {
            const quote = prices[entry.symbol];
            if (!quote) return;
            const value = quote.price * entry.shares;
            const prevPrice = quote.price / (1 + quote.changePercent / 100);
            const dailyPL = (quote.price - prevPrice) * entry.shares;
            totalValue += value;
            totalDailyPL += dailyPL;
            if (entry.avgBuyPrice) totalCostBasis += entry.avgBuyPrice * entry.shares;
        });

        const totalPL = totalCostBasis > 0 ? totalValue - totalCostBasis : null;
        return { totalValue, totalDailyPL, totalPL };
    }, [portfolio, prices]);

    const handleAdd = () => {
        if (!newSymbol.trim() || !newShares) return;
        addPosition(
            newSymbol.trim().toUpperCase(),
            parseFloat(newShares),
            newAvgPrice ? parseFloat(newAvgPrice) : undefined
        );
        setNewSymbol(""); setNewShares(""); setNewAvgPrice("");
    };

    if (portfolio.length === 0 && !isExpanded) return null;

    return (
        <div className="rounded-2xl border bg-card shadow-sm overflow-hidden">
            {/* Header */}
            <button
                onClick={() => setIsExpanded(p => !p)}
                className="w-full flex items-center justify-between p-5 hover:bg-muted/30 transition-colors"
            >
                <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                        <Briefcase className="h-5 w-5 text-primary" />
                    </div>
                    <div className="text-left">
                        <h2 className="font-bold text-lg">Portfolio</h2>
                        <p className="text-sm text-muted-foreground">
                            {portfolio.length} position{portfolio.length !== 1 ? "s" : ""}
                            {" · "}
                            <span className="font-semibold text-foreground">${summary.totalValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-6">
                    {/* Daily P/L */}
                    <div className="text-right hidden sm:block">
                        <p className="text-xs text-muted-foreground">Day P/L</p>
                        <p className={cn("font-bold", summary.totalDailyPL >= 0 ? "text-emerald-500" : "text-rose-500")}>
                            {summary.totalDailyPL >= 0 ? "+" : ""}${Math.abs(summary.totalDailyPL).toFixed(2)}
                        </p>
                    </div>
                    {isExpanded ? <ChevronUp className="h-5 w-5 text-muted-foreground" /> : <ChevronDown className="h-5 w-5 text-muted-foreground" />}
                </div>
            </button>

            {isExpanded && (
                <div className="border-t px-5 pb-5 space-y-4">
                    {/* Portfolio Table */}
                    {portfolio.length > 0 && (
                        <div className="overflow-auto rounded-lg border mt-4">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b bg-muted/50">
                                        <th className="h-10 px-4 text-left font-medium text-muted-foreground">Symbol</th>
                                        <th className="h-10 px-4 text-right font-medium text-muted-foreground">Shares</th>
                                        <th className="h-10 px-4 text-right font-medium text-muted-foreground">Price</th>
                                        <th className="h-10 px-4 text-right font-medium text-muted-foreground">Value</th>
                                        <th className="h-10 px-4 text-right font-medium text-muted-foreground">Day P/L</th>
                                        <th className="h-10 px-4 text-right font-medium text-muted-foreground">Total P/L</th>
                                        <th className="h-10 px-4 text-right font-medium text-muted-foreground"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {portfolio.map(entry => {
                                        const quote = prices[entry.symbol];
                                        const price = quote?.price ?? 0;
                                        const changePercent = quote?.changePercent ?? 0;
                                        const prevPrice = price / (1 + changePercent / 100);
                                        const value = price * entry.shares;
                                        const dailyPL = (price - prevPrice) * entry.shares;
                                        const totalPL = entry.avgBuyPrice ? (price - entry.avgBuyPrice) * entry.shares : null;

                                        return (
                                            <tr key={entry.symbol} className="border-b hover:bg-muted/30 transition-colors">
                                                <td className="p-3 font-bold uppercase">{entry.symbol}</td>
                                                <td className="p-3 text-right">
                                                    <input
                                                        type="number"
                                                        value={entry.shares}
                                                        onChange={e => updateShares(entry.symbol, parseFloat(e.target.value) || 0)}
                                                        className="w-20 text-right bg-transparent border-b border-border focus:outline-none focus:border-primary"
                                                        min="0"
                                                    />
                                                </td>
                                                <td className="p-3 text-right">${price.toFixed(2)}</td>
                                                <td className="p-3 text-right font-semibold">${value.toLocaleString("en-US", { minimumFractionDigits: 2 })}</td>
                                                <td className={cn("p-3 text-right font-semibold", dailyPL >= 0 ? "text-emerald-500" : "text-rose-500")}>
                                                    {dailyPL >= 0 ? "+" : ""}${(Math.abs(dailyPL)).toFixed(2)}
                                                </td>
                                                <td className={cn("p-3 text-right font-semibold", totalPL === null ? "text-muted-foreground" : totalPL >= 0 ? "text-emerald-500" : "text-rose-500")}>
                                                    {totalPL === null ? "N/A" : `${totalPL >= 0 ? "+" : ""}$${Math.abs(totalPL).toFixed(2)}`}
                                                </td>
                                                <td className="p-3 text-right">
                                                    <button onClick={() => removePosition(entry.symbol)} className="text-muted-foreground hover:text-destructive transition-colors">
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Add Position */}
                    <div className="flex flex-col sm:flex-row items-end gap-3 pt-2">
                        <div className="flex-1 space-y-1">
                            <label className="text-xs text-muted-foreground font-medium">Symbol</label>
                            <input
                                type="text"
                                placeholder="e.g. AAPL"
                                value={newSymbol}
                                onChange={e => setNewSymbol(e.target.value.toUpperCase())}
                                className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                            />
                        </div>
                        <div className="w-28 space-y-1">
                            <label className="text-xs text-muted-foreground font-medium">Shares</label>
                            <input
                                type="number"
                                placeholder="0"
                                value={newShares}
                                onChange={e => setNewShares(e.target.value)}
                                className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                min="0"
                            />
                        </div>
                        <div className="w-32 space-y-1">
                            <label className="text-xs text-muted-foreground font-medium">Avg Buy ($)</label>
                            <input
                                type="number"
                                placeholder="Optional"
                                value={newAvgPrice}
                                onChange={e => setNewAvgPrice(e.target.value)}
                                className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                min="0"
                            />
                        </div>
                        <button
                            onClick={handleAdd}
                            disabled={!newSymbol.trim() || !newShares}
                            className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-sm font-medium flex items-center gap-1.5 hover:bg-primary/90 disabled:opacity-40 transition-colors"
                        >
                            <Plus className="h-4 w-4" /> Add
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
