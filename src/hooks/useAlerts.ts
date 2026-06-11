"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useUser } from "@/hooks/useUser";

const BASE_STORAGE_KEY = "stock_alerts";

export interface PriceAlert {
    id: string;
    symbol: string;
    targetPrice: number;
    direction: "above" | "below"; // trigger when price goes above or below
    triggered: boolean;
    createdAt: number;
}

export function useAlerts() {
    const { user, loading: userLoading } = useUser();
    const [alerts, setAlerts] = useState<PriceAlert[]>([]);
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
                setAlerts(JSON.parse(stored));
            } else {
                setAlerts([]); // Reset for new user
            }
        } catch (e) {
            console.error("Failed to load alerts:", e);
        }
        setIsLoaded(true);
    }, [STORAGE_KEY, userLoading]);

    // Persist to localStorage on change
    useEffect(() => {
        if (!isLoaded || !STORAGE_KEY) return;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(alerts));
        } catch (e) {
            console.error("Failed to save alerts:", e);
        }
    }, [alerts, isLoaded, STORAGE_KEY]);

    const addAlert = useCallback((symbol: string, targetPrice: number, direction: "above" | "below") => {
        const newAlert: PriceAlert = {
            id: `${symbol}-${Date.now()}`,
            symbol,
            targetPrice,
            direction,
            triggered: false,
            createdAt: Date.now(),
        };
        setAlerts(prev => [...prev, newAlert]);
    }, []);

    const removeAlert = useCallback((id: string) => {
        setAlerts(prev => prev.filter(a => a.id !== id));
    }, []);

    const markTriggered = useCallback((id: string) => {
        setAlerts(prev =>
            prev.map(a => (a.id === id ? { ...a, triggered: true } : a))
        );
    }, []);

    const checkAlerts = useCallback(
        (symbol: string, currentPrice: number): PriceAlert[] => {
            const triggered: PriceAlert[] = [];
            alerts.forEach(alert => {
                if (alert.symbol !== symbol || alert.triggered) return;
                const shouldTrigger =
                    (alert.direction === "above" && currentPrice >= alert.targetPrice) ||
                    (alert.direction === "below" && currentPrice <= alert.targetPrice);
                if (shouldTrigger) triggered.push(alert);
            });
            return triggered;
        },
        [alerts]
    );

    const getAlertsForSymbol = useCallback(
        (symbol: string) => alerts.filter(a => a.symbol === symbol),
        [alerts]
    );

    return { alerts, addAlert, removeAlert, markTriggered, checkAlerts, getAlertsForSymbol, isLoaded };
}
