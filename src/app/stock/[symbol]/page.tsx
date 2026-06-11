"use client";

import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { StockChart } from "@/components/dashboard/StockChart";
import { AlertsPanel } from "@/components/dashboard/AlertsPanel";
import { PredictionBadge } from "@/components/dashboard/PredictionBadge";
import { useWatchlist } from "@/hooks/useWatchlist";
import {
    Loader2, AlertCircle, ChevronLeft, TrendingUp, TrendingDown,
    Clock, Activity, DollarSign, Star, Newspaper, Building2, Globe
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

// Lazy-load news to reduce initial bundle
const NewsFeed = dynamic(
    () => import("@/components/dashboard/NewsFeed").then(m => ({ default: m.NewsFeed })),
    {
        loading: () => <div className="flex items-center justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>,
        ssr: false,
    }
);

const fetcher = (url: string) => fetch(url).then(res => res.json());

interface CompanyProfile {
    name: string;
    logo: string;
    finnhubIndustry: string;
    exchange: string;
    weburl: string;
    country: string;
    currency: string;
    marketCapitalization: number;
}

export default function StockDetailPage() {
    const params = useParams();
    const symbol = (params.symbol as string).toUpperCase();
    const { isWatched, toggleWatchlist } = useWatchlist();

    const { data, error, isLoading } = useSWR(
        `/api/stocks?symbols=${symbol}`,
        fetcher,
        { refreshInterval: 30000 }
    );

    // Fetch company profile (name, logo, industry) — fire in parallel
    const { data: profile } = useSWR<CompanyProfile>(
        `/api/profile?symbol=${symbol}`,
        fetcher,
        { revalidateOnFocus: false }
    );

    const stock = Array.isArray(data) ? data[0] : null;

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] gap-3">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <p className="text-muted-foreground text-sm animate-pulse">Loading {symbol}...</p>
            </div>
        );
    }

    if (error || !stock || stock.error) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] gap-4 text-center px-4">
                <AlertCircle className="h-12 w-12 text-destructive" />
                <h2 className="text-2xl font-bold">Symbol Not Found</h2>
                <p className="text-muted-foreground">{stock?.error || "We couldn't find data for this stock symbol."}</p>
                <Link href="/" className="bg-primary text-primary-foreground px-6 py-2 rounded-md hover:bg-primary/90 transition-colors">
                    Return to Dashboard
                </Link>
            </div>
        );
    }

    const isPositive = stock.changePercent >= 0;
    const watched = isWatched(symbol);

    // Format market cap
    const formatMarketCap = (mc: number) => {
        if (!mc) return null;
        if (mc >= 1_000_000) return `$${(mc / 1_000_000).toFixed(2)}T`;
        if (mc >= 1_000) return `$${(mc / 1_000).toFixed(2)}B`;
        return `$${mc.toFixed(2)}M`;
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-500 max-w-6xl mx-auto">

            {/* ───── Header ───── */}
            <div className="space-y-4">
                <Link href="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors group">
                    <ChevronLeft className="h-4 w-4 mr-1 group-hover:-translate-x-1 transition-transform" />
                    Back to Market Explorer
                </Link>

                <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                    {/* Company identity */}
                    <div className="flex items-start gap-4">
                        {/* Logo */}
                        {profile?.logo ? (
                            <img
                                src={profile.logo}
                                alt={profile.name}
                                className="h-14 w-14 rounded-xl border bg-white object-contain p-1 shadow-sm flex-shrink-0"
                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                            />
                        ) : (
                            <div className="h-14 w-14 rounded-xl border bg-muted flex items-center justify-center flex-shrink-0">
                                <Building2 className="h-7 w-7 text-muted-foreground" />
                            </div>
                        )}

                        <div className="space-y-1">
                            {/* Symbol + watchlist + predict */}
                            <div className="flex items-center gap-3 flex-wrap">
                                <h1 className="text-4xl md:text-5xl font-extrabold tracking-tighter uppercase">
                                    {symbol}
                                </h1>
                                <button
                                    onClick={() => toggleWatchlist(symbol)}
                                    className={cn(
                                        "p-2 rounded-full border transition-all hover:scale-110",
                                        watched
                                            ? "bg-amber-400/10 border-amber-400/30 text-amber-400"
                                            : "bg-muted border-border text-muted-foreground hover:text-amber-400"
                                    )}
                                    title={watched ? "Remove from watchlist" : "Add to watchlist"}
                                >
                                    <Star className="h-5 w-5" fill={watched ? "currentColor" : "none"} />
                                </button>
                                <PredictionBadge symbol={symbol} />
                            </div>

                            {/* Company name */}
                            {profile?.name ? (
                                <p className="text-xl font-semibold text-muted-foreground">{profile.name}</p>
                            ) : (
                                <div className="h-6 w-48 rounded bg-muted animate-pulse" />
                            )}

                            {/* Tags: industry, exchange, country */}
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                {profile?.finnhubIndustry && (
                                    <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
                                        <Building2 className="h-3 w-3" />
                                        {profile.finnhubIndustry}
                                    </span>
                                )}
                                {profile?.exchange && (
                                    <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-muted border">
                                        {profile.exchange}
                                    </span>
                                )}
                                {profile?.country && (
                                    <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-muted border">
                                        {profile.country}
                                    </span>
                                )}
                                {profile?.weburl && (
                                    <a
                                        href={profile.weburl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-muted border hover:bg-muted/50 transition-colors text-primary"
                                    >
                                        <Globe className="h-3 w-3" />
                                        Website
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Live price pill */}
                    <div className={cn(
                        "flex-shrink-0 rounded-2xl border p-4 text-right min-w-[160px]",
                        isPositive ? "bg-emerald-500/5 border-emerald-500/20" : "bg-rose-500/5 border-rose-500/20"
                    )}>
                        <p className="text-3xl font-extrabold">${stock.price.toFixed(2)}</p>
                        <p className={cn(
                            "text-sm font-bold mt-1 flex items-center justify-end gap-1",
                            isPositive ? "text-emerald-500" : "text-rose-500"
                        )}>
                            {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                            {isPositive ? "+" : ""}{stock.changePercent.toFixed(2)}%
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">Today</p>
                    </div>
                </div>
            </div>

            {/* ───── Main Content ───── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left: Chart + Metrics + News */}
                <div className="lg:col-span-2 space-y-8">
                    <div className="rounded-xl border bg-card p-2 md:p-6 shadow-xl">
                        <StockChart
                            symbol={stock.symbol}
                            currentPrice={stock.price}
                            changePercent={stock.changePercent}
                        />
                    </div>

                    {/* Metric cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <MetricCard label="Day High" value={`$${stock.high?.toFixed(2) ?? '-'}`} icon={<TrendingUp className="h-4 w-4" />} />
                        <MetricCard label="Day Low" value={`$${stock.low?.toFixed(2) ?? '-'}`} icon={<TrendingDown className="h-4 w-4" />} />
                        <MetricCard label="Change" value={`${isPositive ? '+' : ''}${stock.changePercent.toFixed(2)}%`} icon={<Activity className="h-4 w-4" />} trend={isPositive ? 'up' : 'down'} />
                        <MetricCard label="Prev Close" value={`$${stock.previousClose?.toFixed(2) ?? '-'}`} icon={<DollarSign className="h-4 w-4" />} />
                    </div>

                    {/* News — specific to this company */}
                    <div className="rounded-xl border bg-card p-6 shadow-sm space-y-4">
                        <h3 className="font-bold flex items-center gap-2 text-lg">
                            <Newspaper className="h-5 w-5 text-primary" />
                            {profile?.name ? `${profile.name} News` : `${symbol} News`}
                        </h3>
                        <NewsFeed symbol={symbol} />
                    </div>
                </div>

                {/* Right: Market Context + Company Stats + Alerts */}
                <div className="space-y-6">
                    <div className="rounded-xl border bg-card p-6 shadow-sm space-y-4">
                        <h3 className="font-bold flex items-center gap-2">
                            <Clock className="h-5 w-5 text-primary" />
                            Market Context
                        </h3>
                        <DetailItem label="Open" value={`$${stock.open?.toFixed(2) ?? 'N/A'}`} />
                        <DetailItem label="Prev Close" value={`$${stock.previousClose?.toFixed(2) ?? 'N/A'}`} />
                        <DetailItem label="Raw Change" value={stock.change?.toFixed(2) ?? 'N/A'} color={isPositive ? 'text-emerald-500' : 'text-rose-500'} />
                        {profile?.marketCapitalization && (
                            <DetailItem label="Market Cap" value={formatMarketCap(profile.marketCapitalization) ?? 'N/A'} />
                        )}
                        {profile?.currency && (
                            <DetailItem label="Currency" value={profile.currency} />
                        )}
                        <div className="pt-3 border-t text-xs text-muted-foreground italic">
                            Data refreshes every 30 seconds from Finnhub.
                        </div>
                    </div>

                    {/* Price Alerts */}
                    <div className="rounded-xl border bg-card p-6 shadow-sm">
                        <AlertsPanel symbol={symbol} currentPrice={stock.price} />
                    </div>
                </div>
            </div>
        </div>
    );
}

function MetricCard({ label, value, icon, trend }: {
    label: string; value: string; icon: React.ReactNode; trend?: 'up' | 'down'
}) {
    return (
        <div className="rounded-lg border bg-card p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground uppercase">{label}</span>
                <div className="p-1.5 rounded-md bg-muted text-muted-foreground">{icon}</div>
            </div>
            <div className={cn(
                "text-xl font-bold",
                trend === 'up' && "text-emerald-500",
                trend === 'down' && "text-rose-500"
            )}>
                {value}
            </div>
        </div>
    );
}

function DetailItem({ label, value, color }: { label: string; value: string; color?: string }) {
    return (
        <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">{label}</span>
            <span className={cn("font-semibold", color)}>{value}</span>
        </div>
    );
}
