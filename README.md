## Meeting Notes → Follow-up Email

A straightforward application that converts Markdown meeting notes into professionally formatted follow-up emails using templates with variable placeholders.

### Tech Stack

- **Backend:** Node.js + Express + TypeScript + Prisma + PostgreSQL
- **Frontend:** React + TypeScript + Vite

### Getting Started with Docker Compose

**Prerequisites:**
- Docker
- Docker Compose

**Setup:**

1. Create a `.env` file in the project root with these variables:
   ```
   POSTGRES_USER=postgres
   POSTGRES_PASSWORD=postgres
   POSTGRES_DB=notes_email
   DATABASE_URL=postgresql://postgres:postgres@db:5432/notes_email?schema=public
   DEMO_EMAIL=demo@example.com
   DEMO_NAME=Demo User
   EMAIL_FROM="Demo User <demo@example.com>"
   RESEND_API_KEY=
   VITE_API_URL=http://localhost:4000
   ```
2. Start the services:
```bash
   docker compose up --build
```

3. Stop the services:
```bash
   docker compose down
```


3. Access the application:
   - Frontend: http://localhost:5173
   - Backend health check: http://localhost:4000/health

Prisma migrations will run automatically when the backend starts up.

### Demo User

There's no login form. Every request automatically uses the demo user configured in your environment variables. By default:
- Email: `demo@example.com`
- Name: `Demo User`

You can change these by updating `DEMO_EMAIL` and `DEMO_NAME` in your `.env` file.

### Local Development Setup

**Prerequisites:**
- Node.js 20+
- PostgreSQL 16+

**Backend Setup:**

1. Create `.backend/.env`:
   ```
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/notes_email?schema=public
   DEMO_EMAIL=demo@example.com
   DEMO_NAME=Demo User
   EMAIL_FROM="Demo User <demo@example.com>"
   RESEND_API_KEY=
   ```

2. Install and start:
   ```bash
   cd backend
   npm install
   npx prisma generate
   npx prisma migrate dev
   npm run dev
   ```

**Frontend Setup:**

1. Install and start:
   ```bash
   cd frontend
   npm install
   VITE_API_URL=http://localhost:4000 npm run dev
   ```

2. Open http://localhost:5173 in your browser.

### How It Works

The application follows a straightforward workflow:

1. **Create a Note** — Write your meeting notes in Markdown format.
2. **Create a Template** — Define an email template with a subject and HTML body. Use placeholders like `{{note.title}}`, `{{note.summary}}`, and `{{{note.contentHtml}}}` to mark where note data should be inserted.
3. **Compose the Email** — Select a note and template, preview the merged output to make sure everything looks right, add recipient email addresses, and send.
4. **Idempotency** — The frontend generates a unique UUID for each send. The backend tracks this to prevent duplicate emails if you accidentally click send twice.

### Testing

Run the backend unit tests:

```bash
cd backend
npm test
```

Tests cover Markdown parsing, placeholder substitution, and HTML sanitization.

### Documentation

More detailed information is available in these files:

- **ARCHITECTURE.md** — Data model, application flows, idempotency design, error handling, and security considerations
- **RESEARCH_LOG.md** — Research notes on libraries and technical decisions

### Email Provider

By default, the app uses a fake local email provider that logs emails to the console. This is fine for development and testing. To send real emails, set `RESEND_API_KEY` with your Resend API key. Keep in mind that the `from` domain needs to be verified in your Resend account before you can actually send emails from it.