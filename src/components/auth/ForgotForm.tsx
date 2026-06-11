'use client';

import React, { useState } from 'react';
import { Mail, Loader2, ArrowLeft, Send, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

export default function ForgotForm({ onBack }: { onBack: () => void }) {
    const [loading, setLoading] = useState(false);
    const [email, setEmail] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [submitted, setSubmitted] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const response = await fetch('/api/auth/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
            });
            if (response.ok) {
                setSubmitted(true);
            } else {
                const data = await response.json();
                setError(data.error || 'No record found with this email');
            }
        } catch (err) {
            setError('An error occurred');
        } finally {
            setLoading(false);
        }
    };

    if (submitted) {
        return (
            <div className="flex flex-col h-full items-center justify-center text-center space-y-6">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                    <Send className="w-8 h-8 text-primary" />
                </div>
                <div className="space-y-2">
                    <h2 className="text-2xl font-bold text-foreground">Check your email</h2>
                    <p className="text-muted-foreground">We&apos;ve sent a password reset link to <br /><span className="text-foreground font-medium">{email}</span></p>
                </div>
                <button
                    onClick={onBack}
                    className="text-primary hover:underline font-medium transition-colors"
                >
                    Back to login
                </button>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full space-y-6">
            <div className="space-y-2">
                <button
                    onClick={onBack}
                    className="flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors mb-4 group"
                >
                    <ArrowLeft className="w-4 h-4 mr-1 group-hover:-translate-x-1 transition-transform" />
                    Back to login
                </button>
                <h1 className="text-3xl font-bold tracking-tight text-foreground">Forgot password?</h1>
                <p className="text-muted-foreground text-sm">No worries, we&apos;ll send you reset instructions.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                    <label className="text-sm font-medium text-foreground/80 ml-1">Email Address</label>
                    <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <input
                            type="email"
                            required
                            className="w-full bg-background border border-input rounded-xl py-3 pl-10 pr-4 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                            placeholder="name@example.com"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                        />
                    </div>
                </div>

                {error && (
                    <div className="bg-destructive/10 border border-destructive/20 text-destructive text-sm py-3 px-4 rounded-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
                        <AlertCircle className="w-4 h-4" />
                        {error}
                    </div>
                )}

                <button
                    disabled={loading}
                    className="w-full bg-primary text-primary-foreground font-semibold py-3 rounded-xl hover:opacity-90 transition-all flex items-center justify-center space-x-2 group"
                >
                    {loading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                        <>
                            <span>Reset Password</span>
                            <Send className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                        </>
                    )}
                </button>
            </form>
        </div>
    );
}
