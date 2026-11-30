"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import dynamic from "next/dynamic";
import { StockTable } from "@/components/dashboard/StockTable";
import { WatchlistSection } from "@/components/dashboard/WatchlistSection";
import { PortfolioSummary } from "@/components/dashboard/PortfolioSummary";
import { useWatchlist } from "@/hooks/useWatchlist";
import { usePortfolio } from "@/hooks/usePortfolio";
import {
  Loader2, AlertCircle, RefreshCcw, ChevronLeft, ChevronRight,
  ChevronsLeft, ChevronsRight, Search as SearchIcon, Star, GitCompare, BarChart2
} from "lucide-react";
import { cn } from "@/lib/utils";

// Dynamic import for comparison chart to reduce initial bundle
const ComparisonChart = dynamic(
  () => import("@/components/dashboard/ComparisonChart").then(m => ({ default: m.ComparisonChart })),
  { loading: () => <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>, ssr: false }
);

interface SymbolData { symbol: string; description: string; }
interface StockQuote {
  symbol: string; price: number; high: number; low: number;
  change: number; changePercent: number; timestamp: number; error?: string;
}

const fetcher = (url: string) => fetch(url).then(res => {
  if (!res.ok) throw new Error('API error');
  return res.json();
});
const PAGE_SIZE = 15;

import { DashboardChatbot } from "@/components/dashboard/DashboardChatbot";

export default function DashboardPage() {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<"market" | "watchlist" | "compare">("market");
  const [compareSymbols, setCompareSymbols] = useState<string[]>([]);
  const [sortConfig, setSortConfig] = useState<{ key: 'price' | 'changePercent' | null; direction: 'asc' | 'desc' }>({ key: null, direction: 'desc' });
  const [isLiveSyncEnabled, setIsLiveSyncEnabled] = useState(true);
  const { watchlist, toggleWatchlist, removeFromWatchlist, isLoaded: watchlistLoaded } = useWatchlist();
  const { portfolio, isLoaded: portfolioLoaded } = usePortfolio();

  const [allMarketQuotes, setAllMarketQuotes] = useState<Record<string, StockQuote>>({});

  const handleSort = (key: 'price' | 'changePercent') => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
    setIsLiveSyncEnabled(false);
  };

  const dataMoving = !watchlistLoaded || !portfolioLoaded;
  const isInitialUser = watchlist.length === 0 && portfolio.length === 0 && !dataMoving;

  // 1. Fetch ALL symbols
  const { data: allSymbols, error: symbolsError, isLoading: symbolsLoading } = useSWR<SymbolData[]>(
    '/api/symbols', fetcher, { revalidateOnFocus: false }
  );

  // 2. Filter symbols
  const filteredSymbols = useMemo(() => {
    if (!allSymbols) return [];
    if (!searchTerm) return allSymbols;
    const term = searchTerm.toUpperCase();
    return allSymbols.filter(s => s.symbol.includes(term) || s.description?.toUpperCase().includes(term));
  }, [allSymbols, searchTerm]);

  // 3. Sorting logic (using accumulated quotes to avoid circular dependency)
  const sortedSymbols = useMemo(() => {
    if (!sortConfig.key) return filteredSymbols;

    return [...filteredSymbols].sort((a, b) => {
      const quoteA = allMarketQuotes[a.symbol];
      const quoteB = allMarketQuotes[b.symbol];

      const valA = sortConfig.key === 'price' ? (quoteA?.price ?? -1) : (quoteA?.changePercent ?? -100);
      const valB = sortConfig.key === 'price' ? (quoteB?.price ?? -1) : (quoteB?.changePercent ?? -100);

      return sortConfig.direction === 'desc' ? valB - valA : valA - valB;
    });
  }, [filteredSymbols, sortConfig, allMarketQuotes]);

  // 4. Pagination
  const pageSymbols = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return sortedSymbols.slice(start, start + PAGE_SIZE);
  }, [sortedSymbols, currentPage]);

  const totalPages = Math.ceil(sortedSymbols.length / PAGE_SIZE);

  // 5. Fetch quotes for current page
  const symbolQuery = pageSymbols.map(s => s.symbol).join(",");
  const { data: quotes, mutate: mutateQuotes, isLoading: quotesLoading, isValidating: quotesValidating } = useSWR<StockQuote[]>(
    symbolQuery ? `/api/stocks?symbols=${symbolQuery}` : null,
    fetcher,
    { refreshInterval: isLiveSyncEnabled ? 30000 : 0 }
  );

  // Update accumulated quotes whenever new ones are fetched
  useEffect(() => {
    if (quotes) {
      setAllMarketQuotes(prev => {
        const next = { ...prev };
        quotes.forEach(q => { if (!q.error) next[q.symbol] = q; });
        return next;
      });
    }
  }, [quotes]);

  // Build price map for portfolio
  const priceMap = useMemo(() => {
    const map: Record<string, { price: number; changePercent: number }> = {};
    Object.values(allMarketQuotes).forEach(q => {
      map[q.symbol] = { price: q.price, changePercent: q.changePercent };
    });
    return map;
  }, [allMarketQuotes]);

  useEffect(() => { setCurrentPage(1); }, [searchTerm]);

  const handleToggleCompare = (symbol: string) => {
    setCompareSymbols(prev =>
      prev.includes(symbol) ? prev.filter(s => s !== symbol) : [...prev, symbol]
    );
  };

  if (symbolsError) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <h2 className="text-xl font-bold">Failed to load market symbols</h2>
        <p className="text-muted-foreground">Check your Finnhub API configuration.</p>
      </div>
    );
  }

  if (dataMoving) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4 animate-in fade-in">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="text-muted-foreground font-medium">Restoring your workspace...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Personalized Welcome */}
      {isInitialUser && !searchTerm && (
        <div className="bg-gradient-to-r from-primary/10 to-blue-600/10 border border-primary/20 rounded-3xl p-8 mb-8">
          <h2 className="text-3xl font-bold mb-2">Welcome to your Dashboard! 🚀</h2>
          <p className="text-muted-foreground max-w-xl">
            You haven't added any stocks yet. Star a symbol in the market list below to build your watchlist, or add shares in the portfolio section once you're ready.
          </p>
        </div>
      )}

      {/* Portfolio Summary - Always visible, handles its own empty state */}
      <PortfolioSummary prices={priceMap} />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight">Market Explorer</h1>
          <p className="text-muted-foreground font-medium text-lg">Real-time global market data feed.</p>
        </div>
        <div className="relative w-full max-w-sm">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            id="market-search"
            name="market-search"
            placeholder="Search by symbol or company..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full h-12 rounded-2xl border border-input bg-card px-10 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-all"
          />
        </div>
      </div>

      {/* Tab Navigation - Always visible to show feature set */}
      <div className="flex items-center gap-1 p-1 bg-muted rounded-xl w-fit">
        {[
          { key: "market" as const, icon: BarChart2, label: "Market" },
          { key: "watchlist" as const, icon: Star, label: `Watchlist (${watchlist.length})` },
          { key: "compare" as const, icon: GitCompare, label: `Compare (${compareSymbols.length})` },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all text-white",
              activeTab === tab.key
                ? "bg-background shadow-sm text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === "watchlist" && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Star className="h-5 w-5 text-amber-400" fill="currentColor" />
            Your Watchlist
          </h2>
          <WatchlistSection
            watchlist={watchlist}
            onRemove={removeFromWatchlist}
            compareSymbols={compareSymbols}
            onToggleCompare={handleToggleCompare}
          />
        </div>
      )}

      {activeTab === "compare" && (
        <div className="rounded-2xl border bg-card p-6 shadow-xl space-y-4">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <GitCompare className="h-5 w-5 text-primary" />
            Stock Comparison
          </h2>
          <ComparisonChart symbols={compareSymbols} />
        </div>
      )}

      {activeTab === "market" && (
        <div className="space-y-6">
          {/* Stats Bar */}
          <div className="flex items-center justify-between bg-muted/30 p-4 rounded-xl border border-border/50">
            <div className="flex items-center gap-4 text-sm font-medium">
              <span className="text-muted-foreground">Showing</span>
              <span className="bg-primary/10 text-primary px-3 py-1 rounded-full">
                {filteredSymbols.length.toLocaleString()} Stocks
              </span>
              {searchTerm && <span className="text-muted-foreground italic">matching "{searchTerm}"</span>}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1 || symbolsLoading}
                className="p-2 rounded-lg border bg-card hover:bg-muted disabled:opacity-30 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-sm font-bold min-w-[100px] text-center">
                Page {currentPage} of {totalPages || 1}
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages || symbolsLoading}
                className="p-2 rounded-lg border bg-card hover:bg-muted disabled:opacity-30 transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {symbolsLoading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-4">
              <Loader2 className="h-10 w-12 animate-spin text-primary" />
              <p className="text-muted-foreground animate-pulse">Initializing Global Market Index...</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <h2 className="text-xl font-bold">Interactive Ticker</h2>
                <button
                  onClick={async () => {
                    const newState = !isLiveSyncEnabled;
                    setIsLiveSyncEnabled(newState);

                    if (newState && symbolQuery) {
                      try {
                        await fetch(`/api/stocks?symbols=${symbolQuery}&refresh=true`);
                        await mutateQuotes();
                      } catch (err) {
                        console.error("Live Sync failed:", err);
                      }
                    }
                  }}
                  className={cn(
                    "text-xs flex items-center gap-2 px-3 py-1.5 rounded-full font-bold transition-all border",
                    isLiveSyncEnabled
                      ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/20"
                      : "bg-amber-500/10 text-amber-600 border-amber-500/20 hover:bg-amber-500/20"
                  )}
                  disabled={quotesLoading || quotesValidating}
                >
                  <RefreshCcw className={cn("h-3 w-3", (quotesLoading || quotesValidating) && "animate-spin")} />
                  {quotesValidating ? "Syncing..." : (isLiveSyncEnabled ? "Live Sync: Enabled" : "Live Sync: Paused")}
                </button>
              </div>

              <div className="bg-card rounded-2xl border shadow-xl overflow-hidden relative">
                {(quotesLoading || quotesValidating) && (
                  <div className="absolute inset-0 bg-background/40 backdrop-blur-[1px] z-10 flex items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                )}
                <StockTable
                  data={quotes || pageSymbols.map(s => ({ symbol: s.symbol, price: 0, high: 0, low: 0, changePercent: 0 }))}
                  watchlist={watchlist}
                  onWatchlistToggle={toggleWatchlist}
                  sortConfig={sortConfig}
                  onSort={handleSort}
                />
              </div>

              {/* Pagination Footer */}
              <div className="flex items-center justify-center gap-4 md:gap-8 py-8">
                <button onClick={() => setCurrentPage(1)} disabled={currentPage === 1}
                  className="flex items-center gap-1 px-3 py-2 rounded-lg border bg-card hover:bg-muted disabled:opacity-30 transition-colors font-medium text-xs md:text-sm" title="First Page">
                  <ChevronsLeft className="h-4 w-4" /><span className="hidden md:inline">First</span>
                </button>
                <button onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} disabled={currentPage === 1}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg border bg-card hover:bg-muted disabled:opacity-30 transition-colors font-medium text-xs md:text-sm">
                  <ChevronLeft className="h-4 w-4" /><span className="hidden md:inline">Previous</span>
                </button>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold bg-primary/10 text-primary px-3 py-1 rounded-md">{currentPage}</span>
                  <span className="text-sm text-muted-foreground italic">of {totalPages || 1}</span>
                </div>
                <button onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} disabled={currentPage === totalPages}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg border bg-card hover:bg-muted disabled:opacity-30 transition-colors font-medium text-xs md:text-sm">
                  <span className="hidden md:inline">Next</span><ChevronRight className="h-4 w-4" />
                </button>
                <button onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}
                  className="flex items-center gap-1 px-3 py-2 rounded-lg border bg-card hover:bg-muted disabled:opacity-30 transition-colors font-medium text-xs md:text-sm" title="Last Page">
                  <span className="hidden md:inline">Last</span><ChevronsRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* AI Dashboard Chatbot */}
      <DashboardChatbot
        allSymbols={allSymbols || []}
        allQuotes={allMarketQuotes}
      />

      {/* Footer Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t">
        <div className="space-y-3">
          <h3 className="font-bold text-lg">Real-Time Connectivity</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Our Market Explorer connects directly to global exchanges via Finnhub. Quotes are verified and refreshed every 30 seconds automatically.
          </p>
        </div>
        <div className="bg-primary/5 rounded-2xl p-6 border border-primary/10">
          <h3 className="font-bold text-lg text-primary mb-2">Power User Tip</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Star stocks to add them to your <strong>Watchlist</strong>, then use the <strong>Compare</strong> tab to view side-by-side line charts. Add shares in the <strong>Portfolio</strong> to track your P/L.
          </p>
        </div>
      </div>
    </div>
  );
}
