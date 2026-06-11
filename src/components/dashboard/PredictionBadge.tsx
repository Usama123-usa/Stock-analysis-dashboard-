"use client";

import { useState } from "react";
import { TrendingUp, TrendingDown, Loader2, BrainCircuit, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface PredictionResult {
    symbol: string;
    signal: "up" | "down";
    confidence: number;
    sma5: number;
    sma20: number;
    currentPrice: number;
    dataPoints: number;
    reasoning: string;
    error?: string;
}

interface PredictionBadgeProps {
    symbol: string;
    /** Compact mode hides the button label – used in table rows */
    compact?: boolean;
}

export function PredictionBadge({ symbol, compact = false }: PredictionBadgeProps) {
    const [prediction, setPrediction] = useState<PredictionResult | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showTooltip, setShowTooltip] = useState(false);

    const fetchPrediction = async (e: React.MouseEvent) => {
        e.stopPropagation(); // prevent table row navigation
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`/api/predict?symbol=${symbol}`);
            const data: PredictionResult = await res.json();
            if (data.error) throw new Error(data.error);
            setPrediction(data);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Prediction failed");
        } finally {
            setLoading(false);
        }
    };

    // Loading skeleton
    if (loading) {
        return (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-muted animate-pulse w-20 h-7">
                <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
                <span className="text-xs text-muted-foreground">...</span>
            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <button
                onClick={fetchPrediction}
                className="flex items-center gap-1 px-2 py-1 rounded-md bg-destructive/10 text-destructive text-xs font-medium hover:bg-destructive/20 transition-colors"
                title={error}
            >
                Retry
            </button>
        );
    }

    // Result badge
    if (prediction) {
        const isUp = prediction.signal === "up";
        return (
            <div className="relative inline-flex items-center gap-1.5">
                {/* Badge */}
                <button
                    onClick={fetchPrediction}
                    className={cn(
                        "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all hover:scale-105 active:scale-95 shadow-sm",
                        isUp
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                            : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                    )}
                    title="Click to refresh prediction"
                >
                    {isUp
                        ? <TrendingUp className="h-3 w-3" />
                        : <TrendingDown className="h-3 w-3" />
                    }
                    <span>{isUp ? "↑ Up" : "↓ Down"}</span>
                    <span className="opacity-75">{prediction.confidence}%</span>
                </button>

                {/* Info tooltip trigger */}
                <button
                    onClick={e => { e.stopPropagation(); setShowTooltip(v => !v); }}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                >
                    <Info className="h-3 w-3" />
                </button>

                {/* Tooltip */}
                {showTooltip && (
                    <div
                        className="absolute bottom-full mb-2 left-0 z-50 w-64 p-3 rounded-xl border bg-popover shadow-xl text-xs space-y-2"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center gap-1.5 font-bold text-sm">
                            <BrainCircuit className="h-4 w-4 text-primary" />
                            SMA Crossover — {symbol}
                        </div>
                        <p className="text-muted-foreground leading-relaxed">{prediction.reasoning}</p>
                        <div className="grid grid-cols-2 gap-2 pt-1 border-t">
                            <div>
                                <p className="text-muted-foreground font-medium">SMA-5</p>
                                <p className="font-bold">${prediction.sma5}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground font-medium">SMA-20</p>
                                <p className="font-bold">${prediction.sma20}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground font-medium">Current</p>
                                <p className="font-bold">${prediction.currentPrice}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground font-medium">Data Points</p>
                                <p className="font-bold">{prediction.dataPoints} days</p>
                            </div>
                        </div>
                        <p className="text-muted-foreground/60 italic text-[10px]">
                            Not financial advice. Based on simple technical analysis.
                        </p>
                        <button
                            onClick={e => { e.stopPropagation(); setShowTooltip(false); }}
                            className="text-xs text-primary hover:underline"
                        >
                            Close
                        </button>
                    </div>
                )}
            </div>
        );
    }

    // Initial "Predict" button
    return (
        <button
            onClick={fetchPrediction}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-card hover:bg-muted text-xs font-semibold transition-all hover:scale-105 active:scale-95 text-muted-foreground hover:text-foreground"
        >
            <BrainCircuit className="h-3 w-3" />
            {!compact && <span>Predict</span>}
        </button>
    );
}
