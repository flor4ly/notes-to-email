import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';
import { getEmailProvider } from '../services/emailProvider.js';
import { markdownToHtml, renderBodyHtml, renderSubject } from '../services/templateEngine.js';

const router = Router();

const previewSchema = z.object({
	noteId: z.string().min(1),
	templateId: z.string().min(1),
	templateVersion: z.number().int().positive().optional()
});

router.post('/preview', async (req, res) => {
	const parsed = previewSchema.safeParse(req.body);
	if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
	const { noteId, templateId, templateVersion } = parsed.data;
	const [note, version] = await Promise.all([
		prisma.note.findFirstOrThrow({ where: { id: noteId, userId: req.user!.id } }),
		getTemplateVersion(templateId, templateVersion)
	]);
	const noteHtml = markdownToHtml(note.contentMd);
	const context = {
		note: {
			title: note.title,
			contentMd: note.contentMd,
			contentHtml: noteHtml,
			summary: note.contentMd.slice(0, 200)
		},
		user: {
			name: req.user!.name,
			email: req.user!.email
		}
	};
	const subject = renderSubject(version.subject, context);
	const html = renderBodyHtml(version.body, context);
	res.json({ subject, html, templateVersionId: version.id, version: version.version });
});

const sendSchema = z.object({
	noteId: z.string().min(1),
	templateId: z.string().min(1),
	templateVersion: z.number().int().positive().optional(),
	to: z.array(z.string().email()).min(1),
	idempotencyKey: z.string().min(10)
});

router.post('/send', async (req, res) => {
	const parsed = sendSchema.safeParse(req.body);
	if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
	const { noteId, templateId, templateVersion, to, idempotencyKey } = parsed.data;

	// prevent duplicate using unique idempotency key
	const existingSend = await prisma.emailSend.findUnique({ where: { idempotencyKey } });
	if (existingSend) {
		return res.json({ id: existingSend.id, status: existingSend.status, reused: true });
	}

	const [note, version] = await Promise.all([
		prisma.note.findFirstOrThrow({ where: { id: noteId, userId: req.user!.id } }),
		getTemplateVersion(templateId, templateVersion)
	]);
	const noteHtml = markdownToHtml(note.contentMd);
	const context = {
		note: {
			title: note.title,
			contentMd: note.contentMd,
			contentHtml: noteHtml,
			summary: note.contentMd.slice(0, 200)
		},
		user: {
			name: req.user!.name,
			email: req.user!.email
		}
	};
	const subject = renderSubject(version.subject, context);
	const html = renderBodyHtml(version.body, context);

	const created = await prisma.emailSend.create({
		data: {
			userId: req.user!.id,
			noteId: note.id,
			templateVersionId: version.id,
			toAddresses: to.join(','),
			subjectRendered: subject,
			bodyRenderedHtml: html,
			status: 'queued',
			idempotencyKey
		}
	});

	const provider = getEmailProvider();
	try {
		const from = process.env.EMAIL_FROM ?? req.user!.email;
		const result = await provider.sendEmail({
			from,
			to,
			subject,
			html,
			idempotencyKey
		});
		const updated = await prisma.emailSend.update({
			where: { id: created.id },
			data: { status: 'sent', providerMessageId: result.messageId }
		});
		return res.json({ id: updated.id, status: updated.status, messageId: updated.providerMessageId });
	} catch (e: any) {
		await prisma.emailSend.update({
			where: { id: created.id },
			data: { status: 'failed', errorMessage: e?.message ?? 'Failed to send' }
		});
		throw Object.assign(new Error('Failed to send email'), { status: 502 });
	}
});

async function getTemplateVersion(templateId: string, versionNumber?: number) {
	if (versionNumber) {
		return prisma.templateVersion.findFirstOrThrow({
			where: { templateId, version: versionNumber }
		});
	}
	return prisma.templateVersion.findFirstOrThrow({
		where: { templateId },
		orderBy: { version: 'desc' }
	});
}

export default router;


