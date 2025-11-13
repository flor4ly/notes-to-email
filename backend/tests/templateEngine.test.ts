import { markdownToHtml, renderBodyHtml, renderSubject } from '../src/services/templateEngine';

describe('templateEngine', () => {
  test('markdownToHtml parses without errors', () => {
    const html = markdownToHtml('# Title\n\n- item');
    expect(html.toLowerCase()).toContain('<h1>title</h1>');
    expect(html.toLowerCase()).toContain('<ul>');
  });

  test('renderSubject replaces variables', () => {
    const subject = renderSubject('Follow-up: {{note.title}}', {
      note: { title: 'Meeting', contentMd: '', contentHtml: '' },
      user: { name: 'Alice', email: 'a@example.com' }
    } as any);
    expect(subject).toBe('Follow-up: Meeting');
  });

  test('renderBodyHtml sanitizes dangerous HTML', () => {
    const body = renderBodyHtml('<div onclick="alert(1)">Hi {{user.name}}</div><script>alert(2)</script>', {
      note: { title: 'T', contentMd: '', contentHtml: '' },
      user: { name: 'Alice', email: 'a@example.com' }
    } as any);
    expect(body).toContain('Hi Alice');
    expect(body).not.toContain('onclick=');
    expect(body).not.toContain('<script>');
  });
});


