"use client";

import { useState, useEffect } from "react";
import { useAlerts, PriceAlert } from "@/hooks/useAlerts";
import { Bell, Plus, Trash2, CheckCircle, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface AlertsPanelProps {
    symbol: string;
    currentPrice: number;
}

export function AlertsPanel({ symbol, currentPrice }: AlertsPanelProps) {
    const { getAlertsForSymbol, addAlert, removeAlert, markTriggered, checkAlerts } = useAlerts();
    const [targetPrice, setTargetPrice] = useState("");
    const [direction, setDirection] = useState<"above" | "below">("above");
    const [toasts, setToasts] = useState<{ id: string; message: string }[]>([]);

    const alerts = getAlertsForSymbol(symbol);

    // Check alerts every time price changes
    useEffect(() => {
        if (!currentPrice) return;
        const triggered = checkAlerts(symbol, currentPrice);
        triggered.forEach(alert => {
            markTriggered(alert.id);
            const message = `🔔 ${alert.symbol} is ${alert.direction === "above" ? "above" : "below"} $${alert.targetPrice}! Current: $${currentPrice.toFixed(2)}`;

            // Try browser notification
            if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
                new Notification("Stock Alert", { body: message, icon: "/favicon.ico" });
            }

            // In-app toast
            const toastId = alert.id;
            setToasts(prev => [...prev, { id: toastId, message }]);
            setTimeout(() => setToasts(prev => prev.filter(t => t.id !== toastId)), 5000);
        });
    }, [currentPrice, symbol, checkAlerts, markTriggered]);

    const requestNotificationPermission = async () => {
        if ("Notification" in window) {
            await Notification.requestPermission();
        }
    };

    const handleAdd = () => {
        const price = parseFloat(targetPrice);
        if (isNaN(price) || price <= 0) return;
        addAlert(symbol, price, direction);
        setTargetPrice("");
    };

    return (
        <div className="space-y-4">
            {/* In-app toasts */}
            <div className="fixed bottom-4 right-4 z-50 space-y-2 min-w-72 max-w-sm pointer-events-none">
                {toasts.map(toast => (
                    <div key={toast.id} className="bg-card border rounded-xl p-4 shadow-2xl text-sm font-medium animate-in slide-in-from-bottom-2 duration-300">
                        {toast.message}
                    </div>
                ))}
            </div>

            {/* Header */}
            <div className="flex items-center justify-between">
                <h3 className="font-bold flex items-center gap-2">
                    <Bell className="h-5 w-5 text-primary" />
                    Price Alerts
                </h3>
                {typeof window !== "undefined" && "Notification" in window && Notification.permission !== "granted" && (
                    <button
                        onClick={requestNotificationPermission}
                        className="text-xs text-muted-foreground hover:text-primary transition-colors underline"
                    >
                        Enable notifications
                    </button>
                )}
            </div>

            {/* Add alert form */}
            <div className="flex flex-col gap-2 p-4 rounded-lg bg-muted/40 border">
                <div className="grid grid-cols-[1fr_auto] gap-2">
                    <select
                        value={direction}
                        onChange={e => setDirection(e.target.value as "above" | "below")}
                        className="h-9 px-2 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                        <option value="above">Price goes above</option>
                        <option value="below">Price goes below</option>
                    </select>
                    <button
                        onClick={handleAdd}
                        disabled={!targetPrice || parseFloat(targetPrice) <= 0}
                        className="h-9 w-9 flex-shrink-0 rounded-md bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 disabled:opacity-40 transition-colors"
                    >
                        <Plus className="h-4 w-4" />
                    </button>
                </div>
                <input
                    type="number"
                    placeholder="Target price, e.g. $150.00"
                    value={targetPrice}
                    onChange={e => setTargetPrice(e.target.value)}
                    className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    min="0"
                />
                <p className="text-xs text-muted-foreground">Current price: <span className="font-semibold text-foreground">${currentPrice?.toFixed(2)}</span></p>
            </div>

            {/* Active Alerts */}
            <div className="space-y-2">
                {alerts.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No alerts set for {symbol}</p>
                ) : (
                    alerts.map(alert => (
                        <div
                            key={alert.id}
                            className={cn(
                                "flex items-center justify-between p-3 rounded-lg border text-sm",
                                alert.triggered ? "bg-emerald-500/10 border-emerald-500/20" : "bg-card"
                            )}
                        >
                            <div className="flex items-center gap-2">
                                {alert.triggered ? (
                                    <CheckCircle className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                                ) : (
                                    <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0" />
                                )}
                                <div>
                                    <p className="font-medium">
                                        {alert.direction === "above" ? "Above" : "Below"} ${alert.targetPrice}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {alert.triggered ? "✅ Triggered" : "⏳ Watching..."}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => removeAlert(alert.id)}
                                className="text-muted-foreground hover:text-destructive transition-colors ml-2"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
