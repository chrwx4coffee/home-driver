import jwt from 'jsonwebtoken';
import prisma from './prisma';
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey';

export const generateToken = (userId: string) => {
    return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '30d' });
};

export const verifyToken = (token: string) => {
    try {
        return jwt.verify(token, JWT_SECRET) as { userId: string };
    } catch (error) {
        return null;
    }
};

export const findUserByToken = async (key: string) => {
    // First check if it matches an admin static token (if we had one, but we use DB tokens)
    // Check DB for token
    const tokenRecord = await prisma.token.findUnique({
        where: { key },
        include: { user: true },
    });

    if (!tokenRecord) return null;
    return tokenRecord.user;
};
