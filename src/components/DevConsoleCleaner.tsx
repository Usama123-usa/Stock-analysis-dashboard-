"use client";

import { useEffect } from "react";

/**
 * This component silences specific informational console messages 
 * that are internal to React and Next.js during development.
 */
export function DevConsoleCleaner() {
    useEffect(() => {
        if (process.env.NODE_ENV !== "development") return;

        const originalLog = console.log;
        const originalWarn = console.warn;

        const SILENCED_MESSAGES = [
            "Download the React DevTools",
            "[HMR] connected"
        ];

        const shouldSilence = (args: any[]) => {
            return args.some(arg =>
                typeof arg === "string" &&
                SILENCED_MESSAGES.some(msg => arg.includes(msg))
            );
        };

        console.log = (...args: any[]) => {
            if (!shouldSilence(args)) {
                originalLog(...args);
            }
        };

        console.warn = (...args: any[]) => {
            if (!shouldSilence(args)) {
                originalWarn(...args);
            }
        };

        return () => {
            console.log = originalLog;
            console.warn = originalWarn;
        };
    }, []);

    return null;
}
