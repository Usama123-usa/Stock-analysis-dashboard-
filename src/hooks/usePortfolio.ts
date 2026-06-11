"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useUser } from "@/hooks/useUser";

const BASE_STORAGE_KEY = "stock_portfolio";

export interface PortfolioEntry {
    symbol: string;
    shares: number;
    avgBuyPrice?: number; // optional: cost basis
}

export function usePortfolio() {
    const { user, loading: userLoading } = useUser();
    const [portfolio, setPortfolio] = useState<PortfolioEntry[]>([]);
    const [isLoaded, setIsLoaded] = useState(false);

    // STORAGE_KEY is now dynamic based on user email
    const STORAGE_KEY = useMemo(() => {
        if (!user?.email) return null;
        return `${BASE_STORAGE_KEY}_${user.email}`;
    }, [user?.email]);

    // Load from localStorage on mount or when user changes
    useEffect(() => {
        if (!STORAGE_KEY || userLoading) return;

        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                setPortfolio(JSON.parse(stored));
            } else {
                setPortfolio([]); // Reset for new user
            }
        } catch (e) {
            console.error("Failed to load portfolio:", e);
        }
        setIsLoaded(true);
    }, [STORAGE_KEY, userLoading]);

    // Persist to localStorage on change
    useEffect(() => {
        if (!isLoaded || !STORAGE_KEY) return;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(portfolio));
        } catch (e) {
            console.error("Failed to save portfolio:", e);
        }
    }, [portfolio, isLoaded, STORAGE_KEY]);

    const addPosition = useCallback((symbol: string, shares: number, avgBuyPrice?: number) => {
        setPortfolio(prev => {
            const existing = prev.find(e => e.symbol === symbol);
            if (existing) {
                return prev.map(e =>
                    e.symbol === symbol ? { ...e, shares, avgBuyPrice: avgBuyPrice ?? e.avgBuyPrice } : e
                );
            }
            return [...prev, { symbol, shares, avgBuyPrice }];
        });
    }, []);

    const removePosition = useCallback((symbol: string) => {
        setPortfolio(prev => prev.filter(e => e.symbol !== symbol));
    }, []);

    const updateShares = useCallback((symbol: string, shares: number) => {
        if (shares <= 0) {
            setPortfolio(prev => prev.filter(e => e.symbol !== symbol));
            return;
        }
        setPortfolio(prev =>
            prev.map(e => (e.symbol === symbol ? { ...e, shares } : e))
        );
    }, []);

    const hasPosition = useCallback(
        (symbol: string) => portfolio.some(e => e.symbol === symbol),
        [portfolio]
    );

    const getPosition = useCallback(
        (symbol: string) => portfolio.find(e => e.symbol === symbol),
        [portfolio]
    );

    return { portfolio, addPosition, removePosition, updateShares, hasPosition, getPosition, isLoaded };
}
