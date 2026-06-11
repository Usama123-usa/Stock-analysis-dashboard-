import { NextResponse } from 'next/server';

const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY;
const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';

// Simple in-memory cache
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_DURATION = 30 * 1000; // 30 seconds

async function fetchQuote(symbol: string, forceRefresh?: boolean) {
    const cached = cache.get(symbol);
    if (!forceRefresh && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        return cached.data;
    }

    const response = await fetch(`${FINNHUB_BASE_URL}/quote?symbol=${symbol}&token=${FINNHUB_API_KEY}`);
    if (!response.ok) {
        throw new Error(`Failed to fetch quote for ${symbol}`);
    }

    const data = await response.json();

    // Finnhub returns d: null if symbol is invalid
    if (data.d === null) {
        throw new Error(`Invalid symbol: ${symbol}`);
    }

    cache.set(symbol, { data, timestamp: Date.now() });
    return data;
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const symbols = searchParams.get('symbols')?.split(',') || ['AAPL', 'TSLA', 'GOOGL'];
    const forceRefresh = searchParams.get('refresh') === 'true';

    if (!FINNHUB_API_KEY) {
        return NextResponse.json({ error: 'FINNHUB_API_KEY is not configured' }, { status: 500 });
    }

    try {
        const quotes = await Promise.all(
            symbols.map(async (symbol) => {
                try {
                    const quote = await fetchQuote(symbol.toUpperCase(), forceRefresh);
                    return {
                        symbol: symbol.toUpperCase(),
                        price: quote.c,
                        high: quote.h,
                        low: quote.l,
                        open: quote.o,
                        previousClose: quote.pc,
                        change: quote.d,
                        changePercent: quote.dp,
                        timestamp: quote.t * 1000,
                    };
                } catch (error: any) {
                    return { symbol: symbol.toUpperCase(), error: error.message };
                }
            })
        );

        return NextResponse.json(quotes);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
