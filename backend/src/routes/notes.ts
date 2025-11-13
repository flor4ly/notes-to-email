import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';

const router = Router();

router.get('/', async (req, res) => {
	const notes = await prisma.note.findMany({
		where: { userId: req.user!.id },
		orderBy: { updatedAt: 'desc' }
	});
	res.json(notes);
});

router.post('/', async (req, res) => {
	const schema = z.object({
		title: z.string().min(1),
		contentMd: z.string().default('')
	});
	const parsed = schema.safeParse(req.body);
	if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
	const body = parsed.data;
	const created = await prisma.note.create({
		data: { userId: req.user!.id, title: body.title, contentMd: body.contentMd }
	});
	res.status(201).json(created);
});

router.put('/:id', async (req, res) => {
	const schema = z.object({
		title: z.string().min(1),
		contentMd: z.string().default('')
	});
	const parsed = schema.safeParse(req.body);
	if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
	const body = parsed.data;
	const updated = await prisma.note.update({
		where: { id: req.params.id },
		data: { title: body.title, contentMd: body.contentMd }
	});
	res.json(updated);
});

router.delete('/:id', async (req, res) => {
	await prisma.note.delete({ where: { id: req.params.id } });
	res.status(204).end();
});

export default router;


