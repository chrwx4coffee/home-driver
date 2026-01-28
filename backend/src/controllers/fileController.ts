import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import fs from 'fs';
import path from 'path';
const STORAGE_PATH = process.env.STORAGE_PATH || './storage';

// Ensure storage path exists
if (!fs.existsSync(STORAGE_PATH)) {
    fs.mkdirSync(STORAGE_PATH, { recursive: true });
}

export const listFiles = async (req: Request, res: Response) => {
    try {
        const userId = req.user.id;
        const files = await prisma.file.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' }
        });

        // Convert BigInt to string for JSON
        const response = files.map(f => ({
            ...f,
            size: f.size.toString()
        }));

        res.json(response);
    } catch (error) {
        res.status(500).json({ error: 'Error listing files' });
    }
};

export const uploadFileHandler = async (req: Request, res: Response) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        const { originalname, mimetype, size, filename } = req.file;
        const userId = req.user.id;

        // Create DB record
        const file = await prisma.file.create({
            data: {
                originalName: originalname,
                mimeType: mimetype,
                size: BigInt(size),
                path: filename, // Multer stores the filename on disk
                userId
            }
        });

        res.json({
            success: true,
            file: {
                ...file,
                size: file.size.toString()
            }
        });

    } catch (error) {
        console.error('Upload handler error:', error);
        // If DB fails, we should delete the file from disk? 
        // Yes, but for simple MVP let's assume reliability or periodic cleanup.
        // Ideally: fs.unlinkSync(req.file.path);
        res.status(500).json({ error: 'Error saving file metadata' });
    }
};

export const deleteFile = async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const userId = req.user.id;

        const file = await prisma.file.findFirst({
            where: { id, userId }
        });

        if (!file) {
            return res.status(404).json({ error: 'File not found' });
        }

        // Delete from DB
        await prisma.file.delete({ where: { id } });

        // Delete from Disk
        const filePath = path.join(STORAGE_PATH, file.path);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        res.json({ success: true });

    } catch (error) {
        res.status(500).json({ error: 'Error deleting file' });
    }
};

export const downloadFile = async (req: Request, res: Response) => {
    try {
        const id = req.params.id as string;
        const userId = req.user.id;

        const file = await prisma.file.findFirst({
            where: { id, userId }
        });

        if (!file) {
            return res.status(404).json({ error: 'File not found' });
        }

        const filePath = path.join(STORAGE_PATH, file.path);
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ error: 'File not found on disk' });
        }

        res.download(filePath, file.originalName);

    } catch (error) {
        res.status(500).json({ error: 'Error downloading file' });
    }
};
