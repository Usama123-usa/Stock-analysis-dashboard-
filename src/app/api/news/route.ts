import { NextResponse } from 'next/server';

const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY;
const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';

// Cache news for 5 minutes to avoid rate limits
const cache = new Map<string, { data: NewsItem[]; timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000;

interface NewsItem {
    id: number;
    headline: string;
    summary: string;
    url: string;
    source: string;
    datetime: number;
    image: string;
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const symbol = searchParams.get('symbol')?.toUpperCase();

    if (!symbol) {
        return NextResponse.json({ error: 'Symbol is required' }, { status: 400 });
    }
    if (!FINNHUB_API_KEY) {
        return NextResponse.json({ error: 'FINNHUB_API_KEY is not configured' }, { status: 500 });
    }

    const cacheKey = symbol;
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        return NextResponse.json(cached.data);
    }

    try {
        // Fetch company profile to get the real company name for filtering
        const profileRes = await fetch(
            `${FINNHUB_BASE_URL}/stock/profile2?symbol=${symbol}&token=${FINNHUB_API_KEY}`
        );
        const profile = profileRes.ok ? await profileRes.json() : null;
        const companyName: string = profile?.name ?? '';

        // Fetch last 14 days of company news (bigger window = more articles to filter)
        const to = new Date();
        const from = new Date();
        from.setDate(from.getDate() - 14);
        const toStr = to.toISOString().split('T')[0];
        const fromStr = from.toISOString().split('T')[0];

        const response = await fetch(
            `${FINNHUB_BASE_URL}/company-news?symbol=${symbol}&from=${fromStr}&to=${toStr}&token=${FINNHUB_API_KEY}`
        );
        if (!response.ok) throw new Error(`Finnhub News API error: ${response.statusText}`);

        const data = await response.json();
        if (!Array.isArray(data)) {
            return NextResponse.json([]);
        }

        // Build keywords from symbol and company name for relevance filtering
        const symbolLower = symbol.toLowerCase();
        const nameParts = companyName
            .toLowerCase()
            .replace(/[^a-z0-9 ]/g, '')   // strip punctuation
            .split(' ')
            .filter(w => w.length > 3);   // skip short words like "Inc", "The"

        const keywords = [symbolLower, ...nameParts];

        const isRelevant = (item: { headline: string; summary: string }) => {
            const text = `${item.headline} ${item.summary}`.toLowerCase();
            // Article is relevant if ANY keyword appears in headline or summary
            return keywords.some(kw => text.includes(kw));
        };

        let articles: NewsItem[] = data
            .filter(isRelevant)
            .sort((a: { datetime: number }, b: { datetime: number }) => b.datetime - a.datetime)
            .slice(0, 15)
            .map((item: {
                id: number; headline: string; summary: string;
                url: string; source: string; datetime: number; image: string;
            }) => ({
                id: item.id,
                headline: item.headline,
                summary: item.summary,
                url: item.url,
                source: item.source,
                datetime: item.datetime,
                image: item.image,
            }));

        // If filtering removed everything, return top 10 unfiltered (better than nothing)
        if (articles.length === 0) {
            articles = data
                .sort((a: { datetime: number }, b: { datetime: number }) => b.datetime - a.datetime)
                .slice(0, 10)
                .map((item: {
                    id: number; headline: string; summary: string;
                    url: string; source: string; datetime: number; image: string;
                }) => ({
                    id: item.id,
                    headline: item.headline,
                    summary: item.summary,
                    url: item.url,
                    source: item.source,
                    datetime: item.datetime,
                    image: item.image,
                }));
        }

        cache.set(cacheKey, { data: articles, timestamp: Date.now() });
        return NextResponse.json(articles);
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
