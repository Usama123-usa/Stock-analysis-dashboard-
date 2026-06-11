'use client';

import React, { useState } from 'react';
import { User, LogOut, ChevronDown, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUser } from '@/hooks/useUser';

export default function UserNav() {
    const { user, loading: userLoading } = useUser();
    const [isOpen, setIsOpen] = useState(false);
    const [logoutLoading, setLogoutLoading] = useState(false);

    const handleLogout = async () => {
        setLogoutLoading(true);
        await fetch('/api/auth/logout', { method: 'POST' });
        window.location.href = '/auth';
    };

    if (userLoading || !user) return null;

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 p-1.5 px-3 rounded-full bg-muted/50 hover:bg-muted transition-colors border border-border"
            >
                <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-primary-foreground">
                    <User className="w-4 h-4" />
                </div>
                <span className="text-sm font-medium max-w-[100px] truncate text-foreground">{user.name || user.email}</span>
                <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <>
                        <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
                        <motion.div
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            className="absolute left-0 mt-2 w-48 bg-card border border-border rounded-2xl shadow-xl z-50 overflow-hidden"
                        >
                            <div className="p-3 border-b border-border">
                                <p className="text-xs text-muted-foreground font-medium">Logged in as</p>
                                <p className="text-sm font-semibold truncate text-foreground">{user.email}</p>
                            </div>
                            <button
                                onClick={handleLogout}
                                disabled={logoutLoading}
                                className="w-full flex items-center gap-2 p-3 text-sm text-destructive hover:bg-destructive/10 transition-colors"
                            >
                                {logoutLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
                                Logout
                            </button>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </div>
    );
}
