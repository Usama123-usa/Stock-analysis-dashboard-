import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function POST(request: Request) {
    try {
        const { email } = await request.json();

        if (!email) {
            return NextResponse.json(
                { error: 'Email is required' },
                { status: 400 }
            );
        }

        // Check if user exists
        const [rows]: any = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
        if (rows.length === 0) {
            // For security, don't reveal if user exists or not
            return NextResponse.json(
                { message: 'If an account exists with that email, a reset link has been sent.' },
                { status: 200 }
            );
        }

        // In a real app, you would:
        // 1. Generate a secure token
        // 2. Save it in the database with an expiry
        // 3. Send an email with a link like /reset-password?token=XYZ

        console.log(`Password reset requested for: ${email}`);

        return NextResponse.json(
            { message: 'If an account exists with that email, a reset link has been sent.' },
            { status: 200 }
        );
    } catch (error: any) {
        console.error('Forgot password error:', error);
        return NextResponse.json(
            { error: 'Internal Server Error' },
            { status: 500 }
        );
    }
}
