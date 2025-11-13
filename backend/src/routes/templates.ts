import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';

const router = Router();

router.get('/', async (req, res) => {
	const templates = await prisma.template.findMany({
		where: { userId: req.user!.id },
		include: { versions: { orderBy: { version: 'desc' }, take: 1 } },
		orderBy: { updatedAt: 'desc' }
	});
	res.json(templates);
});

router.post('/', async (req, res) => {
	const schema = z.object({
		name: z.string().min(1),
		subject: z.string().min(1),
		body: z.string().min(1)
	});
	const parsed = schema.safeParse(req.body);
	if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
	const body = parsed.data;
	const created = await prisma.$transaction(async (tx) => {
		const t = await tx.template.create({
			data: { userId: req.user!.id, name: body.name }
		});
		await tx.templateVersion.create({
			data: {
				templateId: t.id,
				version: 1,
				subject: body.subject,
				body: body.body
			}
		});
		return t;
	});
	res.status(201).json(created);
});

router.put('/:id', async (req, res) => {
	const schema = z.object({
		name: z.string().min(1).optional(),
		subject: z.string().min(1).optional(),
		body: z.string().min(1).optional()
	}).refine(d => !!(d.name || d.subject || d.body), { message: 'No changes' });
	const parsed = schema.safeParse(req.body);
	if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
	const body = parsed.data;
	const updated = await prisma.$transaction(async (tx) => {
		if (body.name) {
			await tx.template.update({ where: { id: req.params.id }, data: { name: body.name } });
		}
		if (body.subject || body.body) {
			const last = await tx.templateVersion.findFirst({
				where: { templateId: req.params.id },
				orderBy: { version: 'desc' }
			});
			const nextVersion = (last?.version ?? 0) + 1;
			await tx.templateVersion.create({
				data: {
					templateId: req.params.id,
					version: nextVersion,
					subject: body.subject ?? last?.subject ?? '',
					body: body.body ?? last?.body ?? ''
				}
			});
		}
		return tx.template.findUnique({
			where: { id: req.params.id },
			include: { versions: { orderBy: { version: 'desc' } } }
		});
	});
	res.json(updated);
});

router.delete('/:id', async (req, res) => {
	await prisma.template.delete({ where: { id: req.params.id } });
	res.status(204).end();
});

router.get('/:id/versions', async (req, res) => {
	const versions = await prisma.templateVersion.findMany({
		where: { templateId: req.params.id },
		orderBy: { version: 'desc' }
	});
	res.json(versions);
});

export default router;


