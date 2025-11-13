import React, { useEffect, useMemo, useState } from 'react';

type Note = { id: string; title: string; contentMd: string; updatedAt: string };
type Template = { id: string; name: string };
type Version = { id: string; version: number; subject: string; body: string };

const API = import.meta.env.VITE_API_URL ?? 'http://localhost:4000';

export default function App() {
	const [tab, setTab] = useState<'notes'|'templates'|'compose'>('compose');
	return (
		<div style={{ fontFamily: 'system-ui', maxWidth: 960, margin: '24px auto', padding: 16 }}>
			<h1>Meeting Notes → Follow-up Email</h1>
			<nav style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
				<button onClick={() => setTab('notes')}>Notes</button>
				<button onClick={() => setTab('templates')}>Templates</button>
				<button onClick={() => setTab('compose')}>Compose</button>
			</nav>
			{tab === 'notes' && <Notes />}
			{tab === 'templates' && <Templates />}
			{tab === 'compose' && <Compose />}
		</div>
	);
}

function Notes() {
	const [notes, setNotes] = useState<Note[]>([]);
	const [title, setTitle] = useState('');
	const [contentMd, setContentMd] = useState('');
	useEffect(() => { fetch(`${API}/api/notes`).then(r => r.json()).then(setNotes); }, []);
	return (
		<div>
			<h2>Notes</h2>
			<div style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
				<input placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} />
				<textarea placeholder="Markdown content" rows={8} value={contentMd} onChange={e => setContentMd(e.target.value)} />
				<button onClick={async () => {
					const res = await fetch(`${API}/api/notes`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, contentMd }) });
					if (res.ok) {
						setTitle(''); setContentMd('');
						setNotes(await (await fetch(`${API}/api/notes`)).json());
					}
				}}>Create</button>
			</div>
			<ul>
				{notes.map(n => <li key={n.id}><strong>{n.title}</strong> <small>{new Date(n.updatedAt).toLocaleString()}</small></li>)}
			</ul>
		</div>
	);
}

function Templates() {
	const [templates, setTemplates] = useState<Template[]>([]);
	const [name, setName] = useState('');
	const [subject, setSubject] = useState('Follow-up: {{note.title}}');
	const [body, setBody] = useState('<p>Hi,</p><p>Here is a summary: {{note.summary}}</p><div>{{{note.contentHtml}}}</div>');
	useEffect(() => { fetch(`${API}/api/templates`).then(r => r.json()).then(setTemplates); }, []);
	return (
		<div>
			<h2>Templates</h2>
			<div style={{ display: 'grid', gap: 8, marginBottom: 16 }}>
				<input placeholder="Name" value={name} onChange={e => setName(e.target.value)} />
				<input placeholder="Subject" value={subject} onChange={e => setSubject(e.target.value)} />
				<textarea placeholder="Body (HTML with {{placeholders}})" rows={8} value={body} onChange={e => setBody(e.target.value)} />
				<button onClick={async () => {
					const res = await fetch(`${API}/api/templates`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, subject, body }) });
					if (res.ok) {
						setName('');
						setTemplates(await (await fetch(`${API}/api/templates`)).json());
					}
				}}>Create</button>
			</div>
			<ul>
				{templates.map(t => <li key={t.id}><strong>{t.name}</strong></li>)}
			</ul>
		</div>
	);
}

function Compose() {
	const [notes, setNotes] = useState<Note[]>([]);
	const [templates, setTemplates] = useState<Template[]>([]);
	const [selectedNote, setSelectedNote] = useState<string>('');
	const [selectedTemplate, setSelectedTemplate] = useState<string>('');
	const [versions, setVersions] = useState<Version[]>([]);
	const [selectedVersion, setSelectedVersion] = useState<number | ''>('');
	const [to, setTo] = useState('');
	const [preview, setPreview] = useState<{ subject: string; html: string } | null>(null);
	const idempotencyKey = useMemo(() => crypto.randomUUID(), []);

	useEffect(() => { fetch(`${API}/api/notes`).then(r => r.json()).then(setNotes); }, []);
	useEffect(() => { fetch(`${API}/api/templates`).then(r => r.json()).then(setTemplates); }, []);
	useEffect(() => {
		if (!selectedTemplate) return;
		fetch(`${API}/api/templates/${selectedTemplate}/versions`).then(r => r.json()).then(setVersions);
	}, [selectedTemplate]);

	const loadPreview = async () => {
		if (!selectedNote || !selectedTemplate) return;
		const res = await fetch(`${API}/api/compose/preview`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				noteId: selectedNote,
				templateId: selectedTemplate,
				templateVersion: selectedVersion || undefined
			})
		});
		if (res.ok) setPreview(await res.json());
	};

	const send = async () => {
		const recipients = to.split(',').map(s => s.trim()).filter(Boolean);
		const res = await fetch(`${API}/api/compose/send`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				noteId: selectedNote,
				templateId: selectedTemplate,
				templateVersion: selectedVersion || undefined,
				to: recipients,
				idempotencyKey
			})
		});
		const data = await res.json();
		alert(res.ok ? `Sent! status=${data.status}` : `Failed: ${data.error ?? 'unknown'}`);
	};

	return (
		<div>
			<h2>Compose & Send</h2>
			<div style={{ display: 'grid', gap: 8 }}>
				<select value={selectedNote} onChange={e => setSelectedNote(e.target.value)}>
					<option value="">Select a note</option>
					{notes.map(n => <option key={n.id} value={n.id}>{n.title}</option>)}
				</select>
				<select value={selectedTemplate} onChange={e => setSelectedTemplate(e.target.value)}>
					<option value="">Select a template</option>
					{templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
				</select>
				<select value={selectedVersion} onChange={e => setSelectedVersion(e.target.value ? Number(e.target.value) : '')}>
					<option value="">Latest version</option>
					{versions.map(v => <option key={v.id} value={v.version}>v{v.version}</option>)}
				</select>
				<input placeholder="Recipient emails (comma-separated)" value={to} onChange={e => setTo(e.target.value)} />
				<div style={{ display: 'flex', gap: 8 }}>
					<button onClick={loadPreview}>Preview</button>
					<button onClick={send} disabled={!preview}>Send</button>
				</div>
				{preview && (
					<div style={{ border: '1px solid #ddd', padding: 12, marginTop: 12 }}>
						<div><strong>Subject:</strong> {preview.subject}</div>
						<div dangerouslySetInnerHTML={{ __html: preview.html }} />
					</div>
				)}
			</div>
		</div>
	);
}


