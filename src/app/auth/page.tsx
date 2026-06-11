'use client';

import React, { useState } from 'react';
import AuthLayout from '@/components/auth/AuthLayout';
import AuthCard from '@/components/auth/AuthCard';
import LoginForm from '@/components/auth/LoginForm';
import SignupForm from '@/components/auth/SignupForm';
import ForgotForm from '@/components/auth/ForgotForm';
import { AnimatePresence, motion } from 'framer-motion';

export default function AuthPage() {
    const [isFlipped, setIsFlipped] = useState(false);
    const [showForgot, setShowForgot] = useState(false);

    return (
        <AuthLayout>
            <AnimatePresence mode="wait">
                {!showForgot ? (
                    <motion.div
                        key="auth-card"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.4 }}
                    >
                        <AuthCard
                            isFlipped={isFlipped}
                            front={
                                <LoginForm
                                    onFlip={() => setIsFlipped(true)}
                                    onForgot={() => setShowForgot(true)}
                                />
                            }
                            back={
                                <SignupForm
                                    onFlip={() => setIsFlipped(false)}
                                />
                            }
                        />
                    </motion.div>
                ) : (
                    <motion.div
                        key="forgot-form"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.4 }}
                        className="w-full h-[550px] bg-card border border-border rounded-3xl shadow-lg overflow-hidden p-8"
                    >
                        <ForgotForm onBack={() => setShowForgot(false)} />
                    </motion.div>
                )}
            </AnimatePresence>
        </AuthLayout>
    );
}
