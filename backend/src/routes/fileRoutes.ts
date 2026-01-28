import { Router } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { authenticate } from '../middleware/authMiddleware';
import { listFiles, uploadFileHandler, deleteFile, downloadFile } from '../controllers/fileController';
import prisma from '../utils/prisma';
import fs from 'fs';

const router = Router();
const STORAGE_PATH = process.env.STORAGE_PATH || './storage';

// Multer Storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, STORAGE_PATH);
    },
    filename: (req, file, cb) => {
        // Save as UUID to prevent collisions & encoding issues
        const ext = file.originalname.split('.').pop();
        cb(null, `${uuidv4()}.${ext}`);
    }
});

const upload = multer({ storage });

// Quota Middleware
const checkQuota = async (req: any, res: any, next: any) => {
    try {
        const contentLength = parseInt(req.headers['content-length'] || '0');
        if (contentLength === 0) return next();

        const user = req.user;

        // Calculate current usage
        const files = await prisma.file.findMany({
            where: { userId: user.id },
            select: { size: true }
        });

        const currentUsage = files.reduce((acc, f) => acc + Number(f.size), 0);
        const quota = Number(user.quota);

        // Check if quota exceeded
        // Note: This is an estimation. content-length includes headers/multipart overhead.
        if (quota > 0 && (currentUsage + contentLength) > quota) {
            return res.status(413).json({ error: 'Storage quota exceeded' });
        }

        next();
    } catch (error) {
        console.error('Quota check error', error);
        next(); // Fail open or closed? Fail open for now.
    }
};

router.use(authenticate);

router.get('/', listFiles);
router.post('/', checkQuota, upload.single('file'), uploadFileHandler);
router.delete('/:id', deleteFile);
router.get('/:id/download', downloadFile);

export default router;
