# How Remedy Launcher works

The Node service binds to numeric IPv4 loopback. The public showcase works separately as a static file.

| Component | Responsibility |
| --- | --- |
| `src/cli.js` and `src/manifest.js` | Report status, inspect release metadata, validate the Remedy Browser bridge and start the local service. |
| `src/native-target.js` | Resolve platform package format where supported. This does not check release availability. |
| `scripts/preview-server.cjs` | Serve local assets from `public/` and route the versioned API. |
| `src/api.js` and [OpenAPI](../api/openapi.yaml) | Return catalog, platform, session, transfer and installation data. Validate browser actions. |
| `src/downloads.js` | Serialize transfers, enforce limits, verify the staged bytes and expose prepared attachments. |
| `src/manage-cli.js` and `src/signed-install.js` | Check signatures, stage a file and manage versions under the user account. |
| `public/transfers.mjs` | Read the queue, update the dock and show actions appropriate for each state. |
| `config/ecosystem.json` | Own the 13 project destinations used by the API and showcase. Keep `public/catalog-data.js` in sync. |
| `showcase/index.html` and `scripts/showcase.cjs` | Build the self-contained public feature page. |
| `tests/` | Run the complete suite with `npm test`. |

Use the API from the launcher origin. Reads expose no private keys or file paths. Writes require an exact Origin header and the random session token returned by `GET /api/v1/session`. Installation requires the additional consent header after a user confirmation. The service allows 60 authenticated writes per minute. These controls limit browser requests. A process already running under the local account can read the session. Do not expose the service through a proxy.

No ticket or identity provider is connected. Support drafts are local files. No content from the folder picker is transmitted.

BAREBONES PROJECTS® · CULTURE BY CONCEPT

© 2026 BareBones Projects®. All rights reserved. Client logos, brand marks, and featured project deliverables remain the property of their respective owners.
