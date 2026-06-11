import { NextResponse } from 'next/server';

const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY;
const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';

// Cache company profile for 24 hours (rarely changes)
const cache = new Map<string, { data: CompanyProfile; timestamp: number }>();
const CACHE_DURATION = 24 * 60 * 60 * 1000;

export interface CompanyProfile {
    symbol: string;
    name: string;
    country: string;
    currency: string;
    exchange: string;
    ipo: string;
    marketCapitalization: number;
    shareOutstanding: number;
    logo: string;
    phone: string;
    weburl: string;
    finnhubIndustry: string;
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const symbol = searchParams.get('symbol')?.toUpperCase();

    if (!symbol) {
        return NextResponse.json({ error: 'symbol is required' }, { status: 400 });
    }
    if (!FINNHUB_API_KEY) {
        return NextResponse.json({ error: 'FINNHUB_API_KEY not configured' }, { status: 500 });
    }

    const cached = cache.get(symbol);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        return NextResponse.json(cached.data);
    }

    try {
        const res = await fetch(
            `${FINNHUB_BASE_URL}/stock/profile2?symbol=${symbol}&token=${FINNHUB_API_KEY}`
        );
        if (!res.ok) throw new Error(`Finnhub profile error: ${res.statusText}`);

        const profile = await res.json();

        // Finnhub returns empty object {} if symbol not found
        if (!profile.name) {
            return NextResponse.json(
                { error: `No company profile found for ${symbol}` },
                { status: 404 }
            );
        }

        cache.set(symbol, { data: profile, timestamp: Date.now() });
        return NextResponse.json(profile);
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
