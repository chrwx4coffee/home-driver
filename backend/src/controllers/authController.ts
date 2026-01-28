import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { findUserByToken } from '../utils/auth';

export const verify = async (req: Request, res: Response) => {
    try {
        const { token } = req.body;

        if (!token) {
            return res.status(400).json({ error: 'Token is required' });
        }

        const user = await findUserByToken(token);

        if (!user) {
            return res.status(401).json({ error: 'Invalid token' });
        }

        // Return user info and a session JWT if needed, or just success
        // For this simple app, we might just trust the static token, but returns a session JWT is safer for browser persistence
        // However, the prompt says "Token with header or login screen".
        // Let's return the user role and info.
        res.json({
            success: true,
            user: {
                id: user.id,
                role: user.role,
                quota: user.quota.toString(), // BigInt to string
                createdAt: user.createdAt
            }
        });

    } catch (error: any) {
        console.error('Verify error:', error);
        if (error.meta) console.error('Error meta:', JSON.stringify(error.meta, null, 2));
        res.status(500).json({ error: 'Internal server error' });
    }
};
