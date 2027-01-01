# Paperdesk

A shared document editor for small handoffs, built for the Ajaia AI-Native Full Stack Developer assessment by Shubhanshu Nishad.

[Open the live workspace](https://paperdesk-shubhanshu.vercel.app) -> https://paperdesk-shubhanshu.vercel.app

## Review in two minutes

1. Choose **Maya Chen** in the upper-right demo menu. Create a document or import a UTF-8 `.txt` file. Imports must contain text and stay within 100 KB and 2,500 lines. The browser converts lines into paragraphs without interpreting HTML.
2. Click the title to rename it. Type, select text and apply bold, italic or underline. Try headings, bullets and numbering. Click **Save** or press Ctrl+S / Cmd+S. Wait for **Saved** before leaving. Use the arrow to return, refresh and reopen.
3. Click **Share**, grant access to **Leo Park**, then click **Done**. Go back to the dashboard and switch to Leo. Open **Shared with me**, edit and save. Only the owner can grant access.
4. Switch to **Nina Shah** to check that the document is absent. Return to Maya, review Leo’s update and remove his access. Refresh Leo’s list to verify removal.
5. The printer icon opens the browser print dialog. Choose Save as PDF to export.
6. Use Comments for review notes or enable Suggestion mode. Version history is available from the history button; Trash is available from the dashboard filter.
7. The Export menu supports TXT, JSON and Markdown. The editor also supports duplicate, autosave and keyboard-shortcut help.

No signup, credentials, payment or invitation email required. These are **simulated identities**. All visitors can switch accounts. Use synthetic content only. Saves are explicit and other users must reopen to see updates.

## Local development

Requirements: Java 17, Maven 3.9, PostgreSQL, Node.js 22.12+ or 24 LTS and npm. The live and local environments use separate PostgreSQL databases.

In pgAdmin, create an empty database named `paperdesk` owned by your local PostgreSQL user. Start in the repository root. Use PowerShell and enter your local password at the hidden prompt.

```powershell
cd backend
$env:PGUSER = 'postgres'
$env:PGPASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'PostgreSQL password' -AsSecureString)).Password
mvn spring-boot:run
```

Spring creates tables from `schema.sql` on startup. Defaults are localhost, port 5432 and database paperdesk. Override with PGHOST, PGPORT and PGDATABASE if necessary. Verify [API health](http://localhost:8080/api/health) returns ok.

In a second terminal from the repository root:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev -- --port 5173 --strictPort
```

Open [localhost:5173](http://localhost:5173). The Vite development server defaults to the Java API on localhost:8080. To change origins set FRONTEND_ORIGIN on Spring and VITE_API_URL on Vite, without a trailing slash or /api suffix. Restart both processes. Use Ctrl+C to stop.

## Verification

Run `node tests/workflow.mjs` at the repo root with the Java API running. It uses a fresh document and verifies validation, isolation, editor grants, formatted content, stale write rejection and revocation. It leaves one sample checklist. To run against a separate Vercel test deployment, set API_URL to that origin and BLOB_DEMO to 1 in the test process.

Run `mvn package` inside backend and `npm run build` inside frontend for production builds. The API tests run separately from Maven.

## Deployment

Production uses the React client on Vercel with VITE_API_URL set to https://paperdesk-api-shubhanshu-z9wd.onrender.com. The Docker service runs Java 17 on Render with private Render PostgreSQL. [Check API health](https://paperdesk-api-shubhanshu-z9wd.onrender.com/api/health). The free web service may need time to wake up. If the first load fails, wait a minute and retry. The free database is scheduled to expire on January 31, 2027. The repository includes render.yaml for provisioning. Keep the production frontend origin exact, with no trailing slash.

The earlier fallback can be deployed separately with a connected **private** Vercel Blob store providing BLOB_READ_WRITE_TOKEN to the function. Leave VITE_API_URL unset for this mode. The token must stay server-side. The function uses /api/store and the React client selects that route in production when no external origin is configured.

To deploy the Java path, build backend/Dockerfile from the backend directory, supply PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSWORD, PORT and FRONTEND_ORIGIN, and check /api/health. Set VITE_API_URL to the HTTPS service origin and rebuild the frontend. Changing backends does not migrate existing documents.

For tradeoffs, limits and the AI-assisted workflow see [architecture](ARCHITECTURE.md) and [AI workflow](AI_WORKFLOW.md).
