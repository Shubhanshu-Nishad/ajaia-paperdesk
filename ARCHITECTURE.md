# Paperdesk architecture

## What the reviewer can test

Maya imports a draft, grants Leo access, and reviews Leo’s saved changes. Nina cannot see the file until the owner grants access. The handoff, including removal of access, was the priority. There are no live cursors or background merges.

## Request path

- React renders the dashboard and loads the Tiptap editor on demand. The title and content save in one request. Editor JSON preserves paragraph structure, headings, lists and inline marks. Import converts plain text into text nodes. The original file is not retained.
- The shared client in `frontend/api.js` passes an explicit demo identity in X-User. The server filters lists and checks ownership on grant and revoke. Only a document’s owner or current editor can save it. The identity itself is simulated. A real application must derive it from an authenticated session.
- Each save carries the revision that was opened. A successful update increments the revision. If the document changed or access expired, the client keeps unsaved work and prompts the user to copy it before reopening. Edits typed during an in-flight save stay marked unsaved. A collaborator with an open page can still see previously loaded text after revocation but can no longer save.

## Two implementations, separate data

**Live and local Java backend.** Spring Boot uses JDBC with parameterized PostgreSQL statements. The documents table contains the owner, title, JSON as text, revision and last edit time. A composite primary key on grants_doc prevents duplicate shares. Save checks authorization and revision in the same SQL update. The health endpoint executes a database query. In production Vercel serves React, which calls the Render service over HTTPS. The service reaches Render Postgres using internal connection details. The public browser only receives the API origin.

**Earlier fallback deployment.** Railway temporarily paused free and trial deployments during setup. A Vercel serverless function implements the same operations against one bounded JSON workspace in a private Blob store. Reads bypass the CDN. Conditional writes use the storage ETag to avoid silently losing another request’s update. The server rereads and rechecks permissions when retrying. The function returns a conflict for stale edits. This alternate configuration hosts the client and function together. No database secrets are shipped to the browser.

The shared workflow test runs against either implementation. The fallback adapter reads the full workspace per operation. It is suitable for a small demonstration and caps storage at 3 MB. A document is limited to 600,000 serialized characters and a title to 120. Large workspaces need paginated queries and per-document writes. There is no cross-store sync.

## Scope and next steps

The one stretch feature is print-friendly PDF export via the browser. Manual saving makes the write boundary visible. A plain-text import keeps file handling predictable and leaves DOCX conversion outside scope.

With another 2–4 hours, prioritize signed sessions, per-user quotas and a recovery action that saves a conflicting draft as a new document. Before real use, validate the entire editor schema on the server, add backups and implement audit logging.
