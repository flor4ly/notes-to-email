import Mustache from 'mustache';
import sanitizeHtml from 'sanitize-html';
import { marked } from 'marked';

export type MergeContext = {
	note: {
		title: string;
		contentMd: string;
		summary?: string;
		contentHtml: string;
	};
	user: {
		name: string;
		email: string;
	};
	// Allow extra fields in future
	[key: string]: unknown;
};

export function renderSubject(subjectTemplate: string, context: MergeContext): string {
	return Mustache.render(subjectTemplate, context, {}, ['{{', '}}']).trim();
}

export function renderBodyHtml(bodyTemplate: string, context: MergeContext): string {
	const rendered = Mustache.render(bodyTemplate, context, {}, ['{{', '}}']);
	// Sanitize aggressively for email safety
	const clean = sanitizeHtml(rendered, {
		allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img', 'h1', 'h2', 'h3']),
		allowedAttributes: {
			a: ['href', 'name', 'target', 'rel'],
			img: ['src', 'alt', 'width', 'height'],
			'*': ['style']
		},
		allowedSchemes: ['http', 'https', 'mailto'],
		transformTags: {
			a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' })
		},
		allowedStyles: {
			'*': {
				'text-align': [/^left$|^right$|^center$/],
				'color': [/^#[0-9a-fA-F]{3,6}$/i, /^rgb\(/, /^rgba\(/],
				'background-color': [/^#[0-9a-fA-F]{3,6}$/i, /^rgb\(/, /^rgba\(/]
			}
		}
	});
	return clean;
}

export function markdownToHtml(md: string): string {
	return marked.parse(md, { async: false }) as string;
}


