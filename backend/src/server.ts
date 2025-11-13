import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { demoAuth } from './utils/demoAuth.js';
import { errorHandler } from './utils/errorHandler.js';
import notesRouter from './routes/notes.js';
import templatesRouter from './routes/templates.js';
import composeRouter from './routes/compose.js';

export function createServer() {
	const app = express();
	app.use(helmet());
	app.use(cors({ origin: '*'}));
	app.use(express.json({ limit: '1mb' }));
	app.use(rateLimit({ windowMs: 60_000, max: 120 }));

	app.get('/health', (_req, res) => res.json({ ok: true }));

	app.use(demoAuth);

	app.use('/api/notes', notesRouter);
	app.use('/api/templates', templatesRouter);
	app.use('/api/compose', composeRouter);

	app.use(errorHandler);
	return app;
}


