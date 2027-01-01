# Paperdesk • Shubhanshu Nishad

[Open Paperdesk](https://paperdesk-shubhanshu.vercel.app) · [GitHub repository](https://github.com/Shubhanshu-Nishad/ajaia-paperdesk)

## Review path

No password or payment is required. Select Maya Chen, create a document or import Sample.txt, rename and format it, then save. Share with Leo Park. Switch to Leo and open Shared with me. Edit and save, then switch back to Maya to review the changes. Nina Shah can serve as an unrelated user for the new document.

## Folder contents

- Paperdesk-source.zip contains the Java API, SQL schema, Dockerfile, React app, Vercel adapter, dependency lockfile, automated workflow test and documentation.
- README.md covers local setup, test commands and reviewer steps.
- ARCHITECTURE.md explains the data model, hosting decision, concurrency and constraints.
- AI_WORKFLOW.md records how AI contributed and which assumptions changed.
- SUBMISSION.md is this reviewer index.
- Screenshots/ contains desktop and mobile examples.
- LIVE_URL.txt contains the working product link.
- Sample.txt is a text file for the import flow.
- WALKTHROUGH_VIDEO.txt is the walkthrough link file.

## Coverage

Create, rename, edit, save, reopen, search, sorting, text import, rich formatting, autosave, duplicate, owner-managed grants, shared editing and revocation. Comments, suggestion mode, version history/restore, PDF/Markdown/TXT/JSON export, keyboard shortcuts, and trash/restore/permanent deletion are also available.

The live React frontend on Vercel calls [Spring Boot on Render](https://paperdesk-api-shubhanshu-z9wd.onrender.com/api/health) with Render PostgreSQL. Allow time for the free service to wake up. The alternate Vercel storage implementation is separate. The hosted workspace uses shared demo identities and is intended for sample data only.

The hosted workspace uses simulated identities and is intended for sample data only. There is no real-time collaboration indicator, DOCX parser, password authentication, or advanced role-permission model.
