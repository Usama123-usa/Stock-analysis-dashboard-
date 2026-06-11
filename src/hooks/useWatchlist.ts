"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useUser } from "@/hooks/useUser";

export function useWatchlist() {
    const { user, loading: userLoading } = useUser();
    const [watchlist, setWatchlist] = useState<string[]>([]);
    const [isLoaded, setIsLoaded] = useState(false);

    // STORAGE_KEY is now dynamic based on user email
    const STORAGE_KEY = useMemo(() => {
        if (!user?.email) return null;
        return `stock_watchlist_${user.email}`;
    }, [user?.email]);

    // Load from localStorage on mount or when user changes
    useEffect(() => {
        if (!STORAGE_KEY || userLoading) return;

        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                setWatchlist(JSON.parse(stored));
            } else {
                setWatchlist([]); // Reset for new user
            }
        } catch (e) {
            console.error("Failed to load watchlist:", e);
        }
        setIsLoaded(true);
    }, [STORAGE_KEY, userLoading]);

    // Persist to localStorage on change
    useEffect(() => {
        if (!isLoaded || !STORAGE_KEY) return;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(watchlist));
        } catch (e) {
            console.error("Failed to save watchlist:", e);
        }
    }, [watchlist, isLoaded, STORAGE_KEY]);

    const addToWatchlist = useCallback((symbol: string) => {
        setWatchlist(prev => {
            if (prev.includes(symbol)) return prev;
            return [...prev, symbol];
        });
    }, []);

    const removeFromWatchlist = useCallback((symbol: string) => {
        setWatchlist(prev => prev.filter(s => s !== symbol));
    }, []);

    const toggleWatchlist = useCallback((symbol: string) => {
        setWatchlist(prev => {
            if (prev.includes(symbol)) return prev.filter(s => s !== symbol);
            return [...prev, symbol];
        });
    }, []);

    const isWatched = useCallback(
        (symbol: string) => watchlist.includes(symbol),
        [watchlist]
    );

    return { watchlist, addToWatchlist, removeFromWatchlist, toggleWatchlist, isWatched, isLoaded };
}
