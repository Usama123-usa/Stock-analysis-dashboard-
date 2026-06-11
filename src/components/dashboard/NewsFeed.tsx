"use client";

import useSWR from "swr";
import { Loader2, Newspaper, ExternalLink } from "lucide-react";

// Tiny inline time formatter — avoids the date-fns dependency
function timeAgo(unixSeconds: number): string {
    const diff = Date.now() - unixSeconds * 1000;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
}

const fetcher = (url: string) => fetch(url).then(r => r.json());

interface NewsItem {
    id: number;
    headline: string;
    summary: string;
    url: string;
    source: string;
    datetime: number;
    image?: string;
}

interface NewsFeedProps {
    symbol: string;
}

export function NewsFeed({ symbol }: NewsFeedProps) {
    const { data: news, isLoading, error } = useSWR<NewsItem[]>(
        symbol ? `/api/news?symbol=${symbol}` : null,
        fetcher,
        { revalidateOnFocus: false }
    );

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
        );
    }

    if (error || !news || news.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-10 gap-2 text-center">
                <Newspaper className="h-7 w-7 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">No recent news found for {symbol}</p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {news.map(item => (
                <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex gap-4 p-4 rounded-xl border bg-card hover:bg-muted/40 transition-colors"
                >
                    {item.image && (
                        <img
                            src={item.image}
                            alt=""
                            className="w-20 h-14 object-cover rounded-md flex-shrink-0 hidden sm:block"
                            onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                        />
                    )}
                    <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-semibold leading-tight group-hover:text-primary transition-colors line-clamp-2">
                                {item.headline}
                            </h4>
                            <ExternalLink className="h-3 w-3 flex-shrink-0 text-muted-foreground mt-0.5" />
                        </div>
                        {item.summary && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{item.summary}</p>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                            <span className="text-xs font-medium bg-muted px-2 py-0.5 rounded-full">{item.source}</span>
                            <span className="text-xs text-muted-foreground">
                                {timeAgo(item.datetime)}
                            </span>
                        </div>
                    </div>
                </a>
            ))}
        </div>
    );
}
