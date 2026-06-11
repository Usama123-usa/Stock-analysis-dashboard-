import { NextResponse } from 'next/server';

const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY;
const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';

// Cache for 24 hours as symbol list doesn't change frequently
let symbolsCache: any = null;
let lastFetch: number = 0;
const SYMBOLS_CACHE_DURATION = 24 * 60 * 60 * 1000;

export async function GET() {
    if (!FINNHUB_API_KEY) {
        return NextResponse.json({ error: 'FINNHUB_API_KEY is not configured' }, { status: 500 });
    }

    if (symbolsCache && Date.now() - lastFetch < SYMBOLS_CACHE_DURATION) {
        return NextResponse.json(symbolsCache);
    }

    try {
        // Fetching US Stock symbols
        const response = await fetch(`${FINNHUB_BASE_URL}/stock/symbol?exchange=US&token=${FINNHUB_API_KEY}`);

        if (!response.ok) {
            throw new Error('Failed to fetch symbols from Finnhub');
        }

        const data = await response.json();

        // Sort by symbol and filter for common stocks if possible (Finnhub doesn't always provide type)
        const filtered = data
            .filter((s: any) => s.symbol && s.displaySymbol)
            .map((s: any) => ({
                symbol: s.symbol,
                description: s.description,
                type: s.type,
            }))
            .sort((a: any, b: any) => a.symbol.localeCompare(b.symbol));

        symbolsCache = filtered;
        lastFetch = Date.now();

        return NextResponse.json(filtered);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
