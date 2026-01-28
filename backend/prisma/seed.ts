import { Role } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';
import prisma from '../src/utils/prisma';

async function main() {
    // Check if admin exists
    const adminExists = await prisma.user.findFirst({
        where: { role: Role.ADMIN }
    });

    if (!adminExists) {
        console.log('No admin found. Creating initial admin...');

        // Create Admin User
        const admin = await prisma.user.create({
            data: {
                name: 'Sistem Yöneticisi',
                role: Role.ADMIN,
                quota: BigInt(1024 * 1024 * 1024 * 10), // 10 GB default for admin
            }
        });

        // Create Admin Token
        const tokenKey = 'admin-secret-token-' + uuidv4().slice(0, 8); // Simplified for log visibility on first run

        await prisma.token.create({
            data: {
                key: tokenKey,
                userId: admin.id
            }
        });

        console.log(`
    =============================================
    ADMIN CREATED
    Token: ${tokenKey}
    Use this token to login and manage users.
    =============================================
    `);
    } else {
        console.log('Admin already exists.');
    }
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
