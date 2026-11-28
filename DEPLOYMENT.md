# Deploy Workmate

Workmate can give each allow-listed Google account its own saved workspace. There is no public self-registration. Users need to be listed in `WORKMATE_ALLOWED_EMAILS`. A shared `WORKMATE_ACCESS_PASSWORD` can be kept as a fallback, but everyone using it shares the same workspace. Leave it unset for separate Google-only accounts.

## Configure the server

Set these environment values in the hosting service (do not commit secrets):

- `NVIDIA_API_KEY`: server-side key used for assistant answers.
- `NVIDIA_MODEL`: model ID supported by that key.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`: OAuth web client credentials.
- `WORKMATE_ALLOWED_EMAILS`: comma-separated Google email addresses allowed to sign in, such as `person@example.com`.
- `APP_URL`: the final HTTPS address of the Workmate site.
- `WORKMATE_DATA_DIR`: path for the SQLite database. The default is `./data`; use a mounted persistent volume for a hosted service.
- `WORKMATE_ACCESS_PASSWORD`: optional shared-password fallback. Do not use it if each person should have a separate workspace.

## Google setup

1. Select the Google Cloud project used by this Workmate deployment. Enable **Google Calendar API**, **Gmail API**, and **Google Drive API**.
2. Configure the OAuth consent screen and add test users while the app is in testing. For a wider release, follow Google's verification requirements for the requested Workspace scopes.
3. Create a **Web application** OAuth client. Add the deployed HTTPS site to **Authorized JavaScript origins** and add `https://your-workmate-domain.example/api/google/callback` to **Authorized redirect URIs**. For local development, the redirect is `http://localhost:3002/api/google/callback` (the server selects a nearby port if 3002 is busy).
4. Add the client ID, client secret, site address, and allowed user emails to the host settings. Restart the service.
5. Sign in with an allow-listed Google account, then connect Google Workspace in Workmate Settings. The connected Workspace account must match the account used to sign in.

Workmate requests read-only access to Drive and Gmail messages, permission to save Gmail drafts, and permission to read/add Calendar events. It never sends email. Calendar events are added only after review; invitations are not sent.

## Render notes

The included Render blueprint uses the free web-service plan for trials. Free instances have ephemeral storage, so their SQLite data can disappear after a restart or redeploy. For data that must persist, use a host with a persistent disk or a managed database and configure `WORKMATE_DATA_DIR` accordingly. The free plan should be treated as a demo environment until durable storage is configured.

## Vercel frontend with Render API

The Vercel deployment serves the Vite frontend. The custom `server.mjs` API must run as a Node web service, such as the included Render service; Vercel does not start `server.mjs` as a long-running server. The `api/[...path].js` Vercel function forwards `/api/*` requests to that service and relays sign-in cookies.

1. Deploy the repository's `render.yaml` blueprint. In Render, set `NVIDIA_API_KEY`, `NVIDIA_MODEL`, `WORKMATE_ALLOWED_EMAILS`, and `APP_URL`. Set `APP_URL` to the public Vercel site origin, for example `https://your-workmate.vercel.app`. Add Google OAuth variables if Google sign-in or Workspace connections are enabled. For per-user Google sign-in, leave `WORKMATE_ACCESS_PASSWORD` unset.
2. In Vercel, set `WORKMATE_BACKEND_URL` to the Render service's HTTPS origin only, with no `/api` suffix (for example, `https://your-workmate-api.onrender.com`).
3. In Google Cloud, use `https://your-workmate.vercel.app/api/google/callback` as the authorized redirect URI. The Vercel API proxy forwards the callback to Render.
4. Redeploy the Vercel project after adding `WORKMATE_BACKEND_URL`.

If the backend URL is missing or the Render service is unavailable, sign-in and AI requests cannot complete. Render's free service may take time to wake, and its local SQLite data is not persistent across restarts; use persistent storage for data you need to keep.

## Current boundaries

- Workspace data is separated by Google sign-in email and stored in SQLite. The browser also keeps a local cache. The server database is not encrypted by this app; use a trusted host and its protected persistent storage.
- There is no self-service account creation, password reset, team role system, or admin console. Add/remove individual users through `WORKMATE_ALLOWED_EMAILS`.
- Google access tokens are kept in server memory and may need to be reconnected after a service restart.
- OCR runs locally in the browser for English and German, up to 20 scanned pages per upload. First use downloads OCR worker/language files from jsDelivr. The PDF page images are not uploaded for OCR.
- AI requests and chosen source excerpts are sent to NVIDIA for answers. Google results are included only when the question asks Workmate to search them.
- Feedback ratings stay in the current browser and are not sent to NVIDIA.

## Health and checks

- `/api/health` reports the AI provider, model, and whether a key is configured; it does not make a paid model request.
- Run `npm run build` and `npm run test:run` before deployment.
