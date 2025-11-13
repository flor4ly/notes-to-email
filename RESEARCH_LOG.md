## Research Log

1) Resend API Docs (`https://resend.com/docs/api-reference/emails/send-email`)
   - Spent some time digging through their API docs to understand how the email sending actually works. It's honestly pretty straightforward, which I appreciated. Basically you just hit their `/emails` endpoint with a POST request and throw your JSON payload at it. Nothing fancy there.
   
   - One thing that caught my attention was their `Idempotency-Key` header. They're using it to prevent duplicate sends, which is something I'd been thinking about. If you send the same request twice with the same key, they'll just ignore the second one and return the cached result. Smart approach.
   
   - Oh, and important caveat: if you want to use a custom sender address (the `from` field), you have to verify that domain first. Can't just send from any address you want, which makes sense from a spam perspective but is definitely something to keep in mind for implementation.
   
   - All of this basically sealed the deal for me on using Resend as the default provider. Their idempotency approach also heavily influenced how I decided to handle idempotency on my end—seemed like a proven pattern worth copying.

2) sanitize-html (`https://github.com/apostrophecms/sanitize-html`)
   - I needed a solid way to sanitize HTML on the server side, and this library kept coming up in discussions. Spent a good chunk of time reading through their docs.
   
   - The way it works is you define allowlists for which tags are okay, which attributes those tags can have, and even which URL schemes are safe. It gives you granular control without having to reinvent the wheel. There are built-in presets too, but I went custom since I had specific requirements.
   
   - For our use case, I configured a pretty conservative allowlist—basically just the essentials like formatting tags (`<b>`, `<i>`, `<p>`, etc.) and made sure to strip out anything that could execute code, like event handlers and scripts. Tested it pretty thoroughly and it seems solid.
   
   - This library is what gives me confidence that once I merge template data with notes, everything that comes out the other side is actually safe to send. Feels good not having to worry about XSS vectors sneaking through.

3) Mustache Docs (`https://mustache.github.io/mustache.5.html`)
   - Started looking at templating engines and kept hearing about Mustache. Decided to give it a proper read-through since it seemed lightweight but powerful.
   
   - What I liked most is that it's completely logic-less. That might sound like a limitation, but honestly it's a feature—it means less complexity, fewer edge cases, and crucially, way fewer injection attack vectors. You can't accidentally execute user code in a Mustache template because there's no code execution to begin with.
   
   - One detail that stood out: the difference between `{{ }}` and `{{{ }}}`. Double braces escape HTML, triple braces don't. This is perfect for what I'm doing—I can use escaped braces for user content and unescaped ones specifically where I want to insert pre-cleaned HTML. Gives me fine-grained control.
   
   - I'm also constraining the template context to only known, vetted fields. This keeps the mental model simple for anyone reading the code, and it makes security audits way easier because there's no surprises hiding in the context object.

4) Marked (`https://marked.js.org/`)
   - Needed something to convert Markdown to HTML. Looked at a few options but Marked kept coming up as the fastest and most reliable.
   
   - The architecture I landed on is: take the user's notes (in Markdown), convert them to HTML using Marked, merge that HTML into the template with Mustache, then run the whole thing through sanitize-html. This order is actually pretty important.
   
   - By sanitizing after the merge, I'm catching anything sketchy that might have snuck in at any stage. Plus it simplifies the flow conceptually—there's one single sanitization step, not multiple places where HTML could get through unchecked. Took me a while to figure out the right order, but this feels like the cleanest approach.

5) Stripe Idempotency Guide (`https://stripe.com/docs/idempotency`)
   - I was trying to nail down how to handle idempotency properly, and Stripe's documentation is honestly one of the clearest resources out there on this topic.
   
   - Their approach is elegant: the client generates some kind of unique key (usually a UUID), sends it along with the request, and the server's job is to guarantee uniqueness and never process the same key twice. If you retry with the same key, you get back whatever result was cached from the first attempt.
   
   - I'm basically copying their pattern for my email sending system. I created a unique index on the `EmailSend.idempotencyKey` column in the database to enforce uniqueness at the database level. When the same key comes in again, I just query for it, find the existing record, and return that same result. No double-sending, no weird race conditions to worry about. It's actually pretty bulletproof once you set it up right.
   
   - This was one of those things where I realized Stripe had already solved this problem elegantly, so why not use their solution as a template? Saved me from having to think through all the edge cases myself.