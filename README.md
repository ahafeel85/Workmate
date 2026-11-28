# Workmate AI

Workmate is a private workplace assistant for document questions, AI chat, email drafting, and meeting preparation. It uses React, TypeScript, Tailwind CSS, Vite, a Node.js server, SQLite workspace storage, and the NVIDIA chat API.

## Run locally

1. Install Node.js 24 or newer.
2. Copy `.env.example` to `.env.local` and add your `NVIDIA_API_KEY`.
3. In the project folder, run `npm ci`, then `npm run dev`.
4. Open the local URL Vite prints in the terminal.

Keep API keys and Google OAuth secrets in `.env.local`; never put them in frontend code or commit them.

## Use Workmate

- Ask general questions or use the task shortcuts, including a meeting brief that can use Google Calendar and document sources.
- Upload PDF, DOCX, TXT, Markdown, or CSV files. Scanned PDF OCR runs in your browser for English and German, up to 20 scanned pages per upload.
- Search document names and extracted text, filter by file type, and sort by upload date.
- Click source citations in AI answers to review the cited source label.
- Rate answers as helpful or needing work; ratings stay in the current browser.
- Sign in with an allow-listed Google account for an individual workspace. Workspace documents, conversations, and review items are stored separately by account in SQLite and cached in the browser.
- Connect Google Workspace to search approved Drive, Gmail, and Calendar sources. Workmate saves Gmail drafts only; it never sends email. Calendar changes require review and do not send invitations.

## Accounts and storage

There is no public self-registration. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `WORKMATE_ALLOWED_EMAILS` to enable individual Google sign-in for approved accounts. `WORKMATE_ACCESS_PASSWORD` is an optional shared-password fallback; everyone who uses that password shares one workspace. Leave it unset for separate Google-only accounts.

The SQLite database is written to `WORKMATE_DATA_DIR` (default `./data`). For a hosted deployment, point this at persistent storage. A free ephemeral host can erase the database on restart or redeploy. Google connection tokens are held in server memory, so users may need to reconnect after a server restart.

## Checks

- `npm run build` compiles the production app.
- `npm run test:run` checks workspace storage separation, limits, and validation.

## Deploy

See [DEPLOYMENT.md](./DEPLOYMENT.md) for Google setup, account access, and durable storage requirements.
