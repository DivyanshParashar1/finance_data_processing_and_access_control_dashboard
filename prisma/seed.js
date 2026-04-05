import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/hashPassword.util.js';

////// "npx prisma db seed" to run this file, and load the first admin //////
///// change the credentials in the .env file first ///////

const prisma = new PrismaClient();

const seedAdmin = async () => {
	const adminName = process.env.SEED_ADMIN_NAME || 'System Admin';
	const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
	const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';

	const hashedPassword = await hashPassword(adminPassword);

	const adminUser = await prisma.user.upsert({
		where: {
			email: adminEmail,
		},
		update: {
			name: adminName,
			password: hashedPassword,
			role: 'ADMIN',
			isActive: true,
		},
		create: {
			name: adminName,
			email: adminEmail,
			password: hashedPassword,
			role: 'ADMIN',
			isActive: true,
		},
		select: {
			id: true,
			name: true,
			email: true,
			role: true,
			isActive: true,
		},
	});

	console.log('Admin user seeded successfully');
	console.log(adminUser);
};

seedAdmin()
	.catch((error) => {
		console.error('Failed to seed admin user');
		console.error(error);
		process.exit(1);
	})
	.finally(async () => {
		await prisma.$disconnect();
	});
