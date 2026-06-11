"use client";

import { useEffect, useState } from "react";
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    AreaChart,
    Area,
} from "recharts";
import { cn } from "@/lib/utils";

interface StockChartProps {
    symbol: string;
    currentPrice: number;
    changePercent: number;
}

export function StockChart({ symbol, currentPrice, changePercent }: StockChartProps) {
    const [data, setData] = useState<{ time: string; price: number }[]>([]);
    const [isMounted, setIsMounted] = useState(false);

    // Since Finnhub free doesn't provide easy historical intraday data without lots of calls,
    // we simulate a trend based on current price for visual purposes, 
    // but in a real app, you'd fetch /stock/candle
    useEffect(() => {
        const generateSimulatedData = () => {
            const points = 20;
            const basePrice = currentPrice / (1 + changePercent / 100);
            const newData = Array.from({ length: points }).map((_, i) => ({
                time: `${i}:00`,
                price: basePrice + (currentPrice - basePrice) * (i / points) + (Math.random() - 0.5) * (currentPrice * 0.01),
            }));
            setData(newData);
        };

        if (currentPrice) {
            generateSimulatedData();
        }
        setIsMounted(true);
    }, [symbol, currentPrice, changePercent]);

    const isPositive = changePercent >= 0;

    return (
        <div className="h-[300px] w-full bg-card rounded-lg border p-4 shadow-sm flex flex-col">
            <div className="mb-4 flex items-center justify-between shrink-0">
                <div>
                    <h3 className="text-lg font-bold uppercase">{symbol} Activity</h3>
                    <p className="text-sm text-muted-foreground">Simulated Intraday Trend</p>
                </div>
                <div className="text-right">
                    <p className="text-2xl font-bold">${currentPrice?.toFixed(2)}</p>
                    <p className={cn("text-sm", isPositive ? "text-emerald-500" : "text-rose-500")}>
                        {isPositive ? "+" : ""}{changePercent?.toFixed(2)}%
                    </p>
                </div>
            </div>
            <div className="flex-1 w-full min-h-0 relative">
                {isMounted ? (
                    <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0} debounce={50}>
                        <AreaChart data={data}>
                            <defs>
                                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={isPositive ? "#10b981" : "#f43f5e"} stopOpacity={0.3} />
                                    <stop offset="95%" stopColor={isPositive ? "#10b981" : "#f43f5e"} stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
                            <XAxis
                                dataKey="time"
                                hide={true}
                            />
                            <YAxis
                                domain={['auto', 'auto']}
                                orientation="right"
                                tick={{ fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                                tickFormatter={(value) => `$${value.toFixed(0)}`}
                            />
                            <Tooltip
                                contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', backgroundColor: 'hsl(var(--card))' }}
                                formatter={(value: any) => [`$${Number(value).toFixed(2)}`, "Price"]}
                            />
                            <Area
                                type="monotone"
                                dataKey="price"
                                stroke={isPositive ? "#10b981" : "#f43f5e"}
                                fillOpacity={1}
                                fill="url(#colorPrice)"
                                strokeWidth={2}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                    </div>
                )}
            </div>
        </div>
    );
}

