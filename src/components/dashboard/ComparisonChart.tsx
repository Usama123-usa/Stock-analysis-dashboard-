"use client";

import { useMemo, useState, useEffect } from "react";
import useSWR from "swr";
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid,
    Tooltip, Legend, ResponsiveContainer
} from "recharts";
import { cn } from "@/lib/utils";
import { Loader2, GitCompare } from "lucide-react";

const COLORS = [
    "#6366f1", // indigo
    "#f59e0b", // amber
    "#10b981", // emerald
    "#f43f5e", // rose
    "#3b82f6", // blue
    "#8b5cf6", // violet
    "#06b6d4", // cyan
    "#ec4899", // pink
];

interface ComparisonChartProps {
    symbols: string[];
}

const fetcher = (url: string) => fetch(url).then(r => r.json());

export function ComparisonChart({ symbols }: ComparisonChartProps) {
    const [isMounted, setIsMounted] = useState(false);
    useEffect(() => { setIsMounted(true); }, []);

    // We need to fetch current prices and simulate trend for each symbol
    const symbolQuery = symbols.join(",");
    const { data: quotes, isLoading } = useSWR(
        symbolQuery ? `/api/stocks?symbols=${symbolQuery}` : null,
        fetcher,
        { refreshInterval: 30000 }
    );

    // Generate simulated intraday trend data per symbol
    const chartData = useMemo(() => {
        if (!quotes || !Array.isArray(quotes)) return [];

        const POINTS = 24;
        const timeLabels = Array.from({ length: POINTS }, (_, i) => `${(9 + Math.floor(i / 2)).toString().padStart(2, '0')}:${i % 2 === 0 ? '00' : '30'}`);

        return timeLabels.map((time, i) => {
            const point: Record<string, any> = { time };
            quotes.forEach((q: any) => {
                if (q.error || !q.price) return;
                const base = q.price / (1 + q.changePercent / 100);
                const progress = i / POINTS;
                const noise = (Math.random() - 0.5) * q.price * 0.008;
                point[q.symbol] = parseFloat((base + (q.price - base) * progress + noise).toFixed(2));
            });
            return point;
        });
    }, [quotes]);

    if (symbols.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-64 gap-3 text-center rounded-xl border border-dashed p-8">
                <GitCompare className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm font-medium text-muted-foreground">No stocks selected for comparison</p>
                <p className="text-xs text-muted-foreground">Click the compare icon <span className="inline-block">⇄</span> on any watchlist card</p>
            </div>
        );
    }

    if (isLoading || !isMounted) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Legend / Stat Cards */}
            <div className="flex flex-wrap gap-3">
                {quotes?.map((q: any, i: number) => q && !q.error && (
                    <div key={q.symbol} className="flex items-center gap-2 px-3 py-2 rounded-lg border bg-card text-sm">
                        <div className="h-3 w-3 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                        <span className="font-bold">{q.symbol}</span>
                        <span className="text-muted-foreground">${q.price?.toFixed(2)}</span>
                        <span className={cn("font-semibold", (q.changePercent ?? 0) >= 0 ? "text-emerald-500" : "text-rose-500")}>
                            {(q.changePercent ?? 0) >= 0 ? "+" : ""}{q.changePercent?.toFixed(2)}%
                        </span>
                    </div>
                ))}
            </div>

            {/* Chart */}
            <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                    <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
                        <XAxis dataKey="time" hide tick={{ fontSize: 11 }} tickLine={false} axisLine={false} interval={3} />
                        <YAxis
                            orientation="right"
                            tick={{ fontSize: 11 }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={v => `$${v}`}
                            width={65}
                        />
                        <Tooltip
                            contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))' }}
                            // @ts-ignore – Recharts Formatter union type is overly strict
                            formatter={(value: number) => [`$${value?.toFixed(2) ?? '0.00'}`]}
                        />
                        {symbols.map((symbol, i) => (
                            <Line
                                key={symbol}
                                type="monotone"
                                dataKey={symbol}
                                stroke={COLORS[i % COLORS.length]}
                                strokeWidth={2}
                                dot={false}
                                activeDot={{ r: 4 }}
                            />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
