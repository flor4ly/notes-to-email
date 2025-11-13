export interface SendEmailInput {
	from: string;
	to: string[];
	subject: string;
	html: string;
	text?: string;
	idempotencyKey?: string;
}

export interface EmailProvider {
	sendEmail(input: SendEmailInput): Promise<{ messageId: string }>;
}

// Default provider uses Resend API if RESEND_API_KEY is provided
export class ResendEmailProvider implements EmailProvider {
	private apiKey: string;
	private baseUrl = 'https://api.resend.com';

	constructor(apiKey: string) {
		this.apiKey = apiKey;
	}

	async sendEmail(input: SendEmailInput): Promise<{ messageId: string }> {
		const res = await fetch(`${this.baseUrl}/emails`, {
			method: 'POST',
			headers: {
				'Authorization': `Bearer ${this.apiKey}`,
				'Content-Type': 'application/json',
				'Idempotency-Key': input.idempotencyKey ?? ''
			},
			body: JSON.stringify({
				from: input.from,
				to: input.to,
				subject: input.subject,
				html: input.html,
				text: input.text
			})
		});
		if (!res.ok) {
			const text = await res.text();
			throw Object.assign(new Error(`Email provider error: ${res.status} ${text}`), { status: 502 });
		}
		const data = await res.json() as { id: string };
		return { messageId: data.id };
	}
}

export function getEmailProvider(): EmailProvider {
	const apiKey = process.env.RESEND_API_KEY;
	if (!apiKey) {
		// Fallback fake provider for local dev without network
		return {
			async sendEmail(input: SendEmailInput) {
				// eslint-disable-next-line no-console
				console.log('FAKE EMAIL SENT', {
					from: input.from,
					to: input.to,
					subject: input.subject
				});
				return { messageId: `fake_${Date.now()}` };
			}
		};
	}
	return new ResendEmailProvider(apiKey);
}


