import { Request, Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';

declare global {
	// eslint-disable-next-line @typescript-eslint/no-namespace
	namespace Express {
		interface User {
			id: string;
			email: string;
			name: string;
		}
		interface Request {
			user?: User;
		}
	}
}

export async function demoAuth(req: Request, _res: Response, next: NextFunction) {
	const demoEmail = process.env.DEMO_EMAIL ?? 'demo@example.com';
	const demoName = process.env.DEMO_NAME ?? 'Demo User';
	let user = await prisma.user.findUnique({ where: { email: demoEmail } });
	if (!user) {
		try {
			user = await prisma.user.create({
				data: {
					email: demoEmail,
					name: demoName
				}
			});
		} catch (e: any) {
			// handle race where another request created the user
			user = await prisma.user.findUniqueOrThrow({ where: { email: demoEmail } });
		}
	}
	req.user = { id: user.id, email: user.email, name: user.name ?? 'User' };
	next();
}


