# AI-assisted development

## Division of work

Shubhanshu chose Java, Spring Boot, React and PostgreSQL, requested feature-sized commits and supplied the product brief. OpenAI Codex generated and revised the implementation, ran builds and tests, used GitHub and Vercel integrations to publish it, and drafted the documentation. Earlier hosting practice used a separate notes app. This project started from a fresh repository.

## Decisions and iterations

- **Scope.** Initial planning considered a full authentication system. The brief explicitly accepts simulated accounts. A switcher lets a reviewer test owner, editor and unrelated user in a single window. It does not establish identity securely.
- **Persistence.** The deployment plan assumed Railway availability. Railway reported a temporary trial deployment pause. The Java API was retained and tested against local PostgreSQL. A small Vercel function with private storage was added for a public, persistent review environment. Credentials stay server-side.
- **Frontend.** Following the supplied [PyModel UI guidance](https://github.com/PyModel/react-frontend-skills/tree/main/skills/ui-design), the revision improved focus outlines, document labels and narrow-screen controls. The heavy editor moved out of the initial bundle. The initial JavaScript build fell from about 656 KB to 236 KB before compression.
- **Verification.** An early automated interaction formatted the wrong paragraph. Inspecting the screenshot showed the selection problem. Selecting the target text explicitly and reopening as the recipient verified the heading and bold formatting. A subsequent save returned HTTP 503. The server gained bounded retries with fresh authorization and revision checks. A stable ID per create request avoids duplicates during internal retries. Retrying alone was insufficient. Function logs showed repeated BlobPreconditionFailedError responses even for a new document. Switching the write validator to the ETag from storage metadata before fetching the body resolved the observed failure. Rapid create, edit, grant and collaborator writes then passed.

## Checks

The same scripted workflow tested Spring Boot with a disposable PostgreSQL cluster and the deployed Vercel function. It checks validation, grant and revoke behavior, stale edits and content persistence. Browser checks used Playwright with Edge, including a narrow viewport. Synthetic documents were used for these checks. The demo does not claim simultaneous editing or production-grade authentication.

## Production handoff

After testing the temporary Vercel function, the final deployment moved to Spring Boot with Render Postgres. Render assigned a database name with a suffix. The Blueprint now references the assigned name instead of assuming a fixed database name. The production frontend was rebuilt against the verified Render API. Neither test data nor account credentials were copied from the fallback.
