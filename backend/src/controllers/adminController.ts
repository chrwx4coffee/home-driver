import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { v4 as uuidv4 } from 'uuid';

// Create a new user with a token
export const createUser = async (req: Request, res: Response) => {
    try {
        const { quotaBytes, name } = req.body; // Expecting quota in bytes, optional name

        const user = await prisma.user.create({
            data: {
                name: name || null,
                quota: BigInt(quotaBytes || 0),
            }
        });

        // Generate a long random token
        const tokenKey = uuidv4() + '-' + uuidv4();

        await prisma.token.create({
            data: {
                key: tokenKey,
                userId: user.id
            }
        });

        res.json({
            success: true,
            user: {
                id: user.id,
                name: user.name,
                role: user.role,
                quota: user.quota.toString()
            },
            token: tokenKey
        });

    } catch (error) {
        console.error('Create user error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const listUsers = async (req: Request, res: Response) => {
    try {
        const users = await prisma.user.findMany({
            include: {
                tokens: true,
                _count: {
                    select: { files: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        // Serialize BigInt
        const response = users.map((u: any) => ({
            id: u.id,
            name: u.name,
            role: u.role,
            quota: u.quota.toString(),
            fileCount: u._count.files,
            createdAt: u.createdAt,
            tokens: u.tokens.map((t: any) => t.key) // Only admin sees tokens
        }));

        res.json(response);
    } catch (error) {
        res.status(500).json({ error: 'Error listing users' });
    }
};

export const updateUser = async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const { name, quotaBytes } = req.body;

        const updatedUser = await prisma.user.update({
            where: { id },
            data: {
                name: name !== undefined ? (name as string) : undefined,
                quota: quotaBytes !== undefined ? BigInt(quotaBytes) : undefined,
            }
        });

        res.json({
            success: true,
            user: {
                id: updatedUser.id,
                name: updatedUser.name,
                role: updatedUser.role,
                quota: updatedUser.quota.toString()
            }
        });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ error: 'Error updating user' });
    }
};

export const deleteUser = async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;

        // Cascade delete should handle tokens and files if configured in schema.
        await prisma.user.delete({
            where: { id }
        });

        res.json({ success: true });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Error deleting user' });
    }
};
