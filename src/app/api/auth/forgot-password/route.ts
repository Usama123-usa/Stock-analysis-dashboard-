import { NextResponse } from 'next/server';
import sql from '@/lib/db';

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
        const rows = await sql`SELECT id FROM users WHERE email = ${email}`;
        if (rows.length === 0) {
            return NextResponse.json(
                { message: 'If an account exists with that email, a reset link has been sent.' },
                { status: 200 }
            );
        }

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
