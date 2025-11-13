## Architecture

### Overview

The app is basically built around converting Markdown notes into emails. User writes a note, picks a template with some placeholders, we merge them together, and send it out. Nothing too crazy. Here's the stack:

Express and TypeScript on the backend, Prisma talking to PostgreSQL, React on the frontend. We abstract the email provider so we can use Resend in production but fall back to a fake logger when developing locally. And we've got idempotency built in so you don't accidentally send the same email twice if your browser hiccups or something.

### Data Model

I kept the user model pretty minimal since we're just using a demo user for now.

Notes are straightforward—just Markdown content with a title attached.

Templates are where we store the actual email templates. They have a name and subject/body. But here's the thing: instead of mutating templates every time someone edits them, we create new immutable versions. So template 1, template 2, template 3, etc. This way, when you look back at an email you sent three months ago, you can see exactly what template was used at that time. It's immutable history. Really useful for auditing and debugging.

EmailSend records are created every time someone sends an email. We store the rendered HTML and subject so we have a permanent snapshot of what actually went out. We also track the status (queued, sent, or failed), the message ID from the provider, and the idempotency key.

There's an IdempotencyKey table reserved for future use, but right now we just rely on a unique database constraint to enforce one key per send.

Why set it up this way? The versioning means you always have context. Storing the rendered output means you don't have to worry about data changing later. And the idempotency key guarantees you'll never send something twice by accident.

### Main Flows

Notes are just your standard CRUD—create, list, update, delete. Everything gets scoped to the demo user so there's no cross-contamination.

Templates are a bit more involved. When you create one, we insert the template record and give it a version 1. When you edit it, if you just change the name we update the template itself. But if you change the subject or body, we create a brand new version with the number incremented. The list endpoint is nice because it gives you the latest version right there so you don't have to fetch it separately.

Preview is where the actual rendering happens. You send in a note ID and template ID, optionally specifying which version of the template you want. The endpoint loads both of those, converts the Markdown to HTML, builds a context object from the note, renders the Mustache placeholders into the template, sanitizes the HTML to make sure nothing sketchy got through, and sends back the subject and rendered body.

Send is basically the same as preview but now you're actually sending it to people. You pass in the recipient emails and an idempotency key. The endpoint first checks if we've already processed this idempotency key before. If we have, we just return that previous result—that's how we prevent duplicates. Then we run through the rendering pipeline again, create an EmailSend record in the database marked as queued, call the email provider, and update the record with either success or failure. If it worked, we store the provider's message ID. If it didn't, we store the error.

### Error Handling

All input gets validated with Zod schemas. If something's wrong you get a 400 error back with a consistent JSON shape that just says what went wrong.

If the email provider fails for some reason, we return a 502 but we only show the user a generic message. The actual error gets logged on the server side so we can debug it without exposing implementation details.

Database stuff is handled specifically where it matters. Can't find a record? That's a 404. Tried to violate a unique constraint? That's a 409. Other validation stuff is a 400.

### Idempotency

The client generates a UUID and sends it along with the send request as the idempotency key. The server keeps a unique constraint on EmailSend.idempotencyKey so the database itself enforces that you can only send once per key. If the same key shows up again, the database prevents a duplicate insert and we just return what we got the first time.

As an extra belt-and-suspenders thing, if you're using Resend, we also pass the key as an Idempotency-Key header to their API. So they're also protecting against duplicates on their end.

### Security

We run the rendered HTML through sanitize-html after merging in the placeholders. It has a whitelist of allowed tags and attributes, and anything that could execute code like event handlers gets stripped out completely.

We use Mustache for templates specifically because it's logic-less. There's no way to accidentally execute code. It's just variable substitution, that's it.

Markdown gets converted to HTML and then sanitized. The important thing is that we keep placeholders in the HTML template itself, not in Markdown, so all the sanitization happens in one place instead of scattered around.

We've got express-rate-limit in place to prevent people from hammering the API.

Helmet adds standard security headers to everything.

CORS is wide open right now for the demo, but in production you'd lock it down to your actual frontend origin.

The sender address comes from the EMAIL_FROM environment variable. For this to actually work you need to verify the domain with your email provider first. If you want real per-user sending where each user sends from their own Gmail or Outlook account, that requires OAuth, which is something for the future.

### Provider Setup

The email provider is abstracted behind an interface so you can swap in different implementations. Resend is the default because their API is straightforward and they handle idempotency well. For local development there's a fake in-memory provider that just logs everything to the console so you can see what's happening without needing credentials or internet.

If you need to add SendGrid or Mailgun or SES or OAuth-based providers later, it's just a matter of implementing the same interface and plugging it in.

### Future Stuff

OAuth integration so users can send from their own Gmail or Outlook. Better rate limiting per user and per endpoint. Permissions so only the template creator can edit and use their templates. Plain text email generation alongside the HTML. Maybe MJML support for more complex templates. And a background job queue for sends and retries instead of doing it all synchronously.