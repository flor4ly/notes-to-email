import { NextFunction, Request, Response } from 'express';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
	// eslint-disable-next-line no-console
	console.error(err);
	if (typeof err === 'object' && err && 'status' in err) {
		const anyErr = err as any;
		return res.status(anyErr.status || 500).json({ error: anyErr.message || 'Server error' });
	}
	return res.status(500).json({ error: 'Server error' });
}


