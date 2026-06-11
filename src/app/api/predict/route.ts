import { NextResponse } from 'next/server';

const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY;
const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';

// Cache predictions for 10 minutes
const cache = new Map<string, { data: PredictionResult; timestamp: number }>();
const CACHE_DURATION = 10 * 60 * 1000;

export interface PredictionResult {
    symbol: string;
    signal: 'up' | 'down';
    confidence: number;
    sma5: number;
    sma20: number;
    currentPrice: number;
    dataPoints: number;
    reasoning: string;
    method: 'sma' | 'quote_fallback';
}

function calcSMA(prices: number[], period: number): number {
    const slice = prices.slice(-period);
    if (slice.length < period) return 0;
    return slice.reduce((a, b) => a + b, 0) / period;
}

function clamp(val: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, val));
}

/**
 * Fallback: Use live quote data (open vs current + change%) to give a basic
 * directional signal when candle history is unavailable.
 */
async function quoteFallback(symbol: string): Promise<PredictionResult | null> {
    try {
        const url = `${FINNHUB_BASE_URL}/quote?symbol=${symbol}&token=${FINNHUB_API_KEY}`;
        const res = await fetch(url);
        if (!res.ok) return null;
        const q = await res.json();

        // q = { c: current, d: change, dp: changePercent, h: high, l: low, o: open, pc: prevClose }
        if (!q.c || q.c === 0) return null;

        const changePercent: number = q.dp ?? 0;
        const signal: 'up' | 'down' = changePercent >= 0 ? 'up' : 'down';

        // Confidence based on magnitude of daily change (0.1% → 50%, 3%+ → 85%)
        const confidence = Math.round(clamp(50 + Math.abs(changePercent) * 11, 50, 85));

        const momentum = changePercent.toFixed(2);
        const reasoning = signal === 'up'
            ? `Price is up ${momentum}% today (from $${q.o?.toFixed(2)} open to $${q.c?.toFixed(2)}), suggesting continued short-term bullish momentum. Note: limited to 1-day data.`
            : `Price is down ${Math.abs(parseFloat(momentum))}% today (from $${q.o?.toFixed(2)} open to $${q.c?.toFixed(2)}), suggesting continued short-term bearish momentum. Note: limited to 1-day data.`;

        return {
            symbol,
            signal,
            confidence,
            sma5: q.c,
            sma20: q.pc ?? q.c,
            currentPrice: q.c,
            dataPoints: 1,
            reasoning,
            method: 'quote_fallback',
        };
    } catch {
        return null;
    }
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

    // Check cache
    const cached = cache.get(symbol);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        return NextResponse.json(cached.data);
    }

    try {
        // Attempt 1: Fetch 60 days of daily candles
        const to = Math.floor(Date.now() / 1000);
        const from = to - 60 * 24 * 60 * 60;
        const url = `${FINNHUB_BASE_URL}/stock/candle?symbol=${symbol}&resolution=D&from=${from}&to=${to}&token=${FINNHUB_API_KEY}`;
        const res = await fetch(url);

        let result: PredictionResult | null = null;

        if (res.ok) {
            const candles = await res.json();

            if (candles.s === 'ok' && Array.isArray(candles.c) && candles.c.length >= 5) {
                const closes: number[] = candles.c;
                const currentPrice = closes[closes.length - 1];

                // Use available periods — prefer 20 but fall back to 10 or 5
                const smaPeriod = closes.length >= 20 ? 20 : closes.length >= 10 ? 10 : 5;
                const sma5 = calcSMA(closes, 5);
                const sma20 = calcSMA(closes, smaPeriod);

                const signal: 'up' | 'down' = sma5 > sma20 ? 'up' : 'down';
                const crossoverMag = sma20 > 0 ? Math.abs(sma5 - sma20) / sma20 : 0;
                const confidence = Math.round(clamp(50 + crossoverMag * 1500, 50, 95));

                const last5 = closes.slice(-5);
                const momentum = last5.length >= 2
                    ? ((last5[last5.length - 1] - last5[0]) / last5[0] * 100).toFixed(2)
                    : '0.00';

                const reasoning = signal === 'up'
                    ? `SMA-5 ($${sma5.toFixed(2)}) is above SMA-${smaPeriod} ($${sma20.toFixed(2)}), indicating a short-term bullish trend. Recent 5-day momentum: ${momentum}%.`
                    : `SMA-5 ($${sma5.toFixed(2)}) is below SMA-${smaPeriod} ($${sma20.toFixed(2)}), indicating a short-term bearish trend. Recent 5-day momentum: ${momentum}%.`;

                result = {
                    symbol,
                    signal,
                    confidence,
                    sma5: parseFloat(sma5.toFixed(2)),
                    sma20: parseFloat(sma20.toFixed(2)),
                    currentPrice: parseFloat(currentPrice.toFixed(2)),
                    dataPoints: closes.length,
                    reasoning,
                    method: 'sma',
                };
            }
        }

        // Attempt 2: Fallback to quote-based signal
        if (!result) {
            result = await quoteFallback(symbol);
        }

        if (!result) {
            return NextResponse.json(
                { error: `No data available for ${symbol}. It may be delisted or unsupported.` },
                { status: 422 }
            );
        }

        cache.set(symbol, { data: result, timestamp: Date.now() });
        return NextResponse.json(result);

    } catch (err: unknown) {
        // Last resort: try quote fallback on network errors
        const fallback = await quoteFallback(symbol);
        if (fallback) {
            cache.set(symbol, { data: fallback, timestamp: Date.now() });
            return NextResponse.json(fallback);
        }
        const message = err instanceof Error ? err.message : 'Unknown error';
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
