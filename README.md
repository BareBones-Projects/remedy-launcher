<img src="public/assets/remedy-mark.svg" alt="Remedy" width="84">

# Remedy Launcher
**BAREBONES PROJECTS® · CULTURE BY CONCEPT · 0.11.0-alpha.1**

Search the 13-project directory, prepare offline references, and manage a signed Remedy Launcher download from a local browser. The CLI installs under your account with npm. Native OS packages and automatic updates remain in development.

## Run from source

Use Node.js 22 or 24 with npm. In the project directory, run

```sh
npm run check
npm test
npm run preview
```

Open [Remedy Launcher](http://127.0.0.1:8765/) and choose **Downloads → Project catalog → Prepare → Save file**. For a persistent installation, follow the [user installation guide](INSTALLATION.md).

## What you can do

- **Appearance and catalog:** dark/light shared Remedy Browser theme, neon selected icons and Night Light; open product details for source and release links.
- **Installed:** view the active/previous Remedy-managed staged file, not an OS-wide inventory.

- **Downloads** shows actual bytes, a SHA-256 check, and actions for queueing, pausing, resuming, cancelling, retrying and saving. The catalog, setup guide and OpenAPI definition work offline.
- **Signed releases** require a launcher manifest and independently trusted public keys at startup. The manager stages verified files after confirmation. It never runs them.
- **Support** saves a private draft for review. Use [GitHub Issues](https://github.com/BareBones-Projects/remedy-launcher/issues) for public reports and the [security policy](SECURITY.md) for sensitive issues.
- **Local API** exposes [health](http://127.0.0.1:8765/api/v1/health), repositories, downloads and managed state. See the [OpenAPI contract](api/openapi.yaml).
- **Website** builds a separate interactive page with `npm run showcase`. See [website integration](docs/SHOWCASE.md).

## Documentation

- [Shared Remedy Browser / Remedy visual theme and UI acceptance](docs/UI_THEME.md)
- [Nine-reference review and outstanding work](docs/UI_REFERENCE_REVIEW.md)
- [Architecture and directory map](docs/ARCHITECTURE.md)
- [Installation, permissions and usage](INSTALLATION.md)
- [Development and reproducible commands](docs/DEVELOPMENT.md)
- [Functional and negative-path testing](docs/TESTING.md)
- [Packaging, channels, release gates and rollback](docs/RELEASE.md)
- [Identity migration and design decisions](docs/DECISIONS.md)
- [Security policy, versions and branch policy](SECURITY.md)
- [Changelog](CHANGELOG.md)
- [Alpha readiness and known limitations](docs/ALPHA_READINESS_AUDIT.md)
- [Existing managed install foundation](docs/MANAGED_INSTALL.md)

## Ecosystem directory

The launcher preview groups repository image cards into **Browse & Extensions**, **BareBones Tools & Services**, **BareBones Themes** and **Plugins**. Cards open product details with links to the respective GitHub repository and releases. The directory includes [Remedy Browser](https://github.com/BareBones-Projects/remedy-browser), [Dark Search Extension](https://github.com/BareBones-Projects/dark-search-extention), [TruthMeta](https://github.com/BareBones-Projects/TruthMeta), and other BareBones projects. [BareTools](https://github.com/BareBones-Projects/BareTools) is the free-tools destination. Entries are links, not trust endorsements or installation commands.

## Security and privacy

Use independently authenticated Ed25519 public keys for manifest verification. Local CLI key mappings are a test seam, **not** an automatically trusted source. SHA-256 detects changes to bytes; it is not malware scanning. Browser folder preview uses files explicitly selected by a user; do not submit sensitive files or secrets to support forms. Network requests made by the preview/API depend on how it is hosted. [Security details](SECURITY.md).

## Tests and release status

Run `npm run check && npm test`. Consult [GitHub Actions](https://github.com/BareBones-Projects/Remedy-Launcher/actions) for the exact commit's passing results. The source package workflow is **not** evidence of notarized/signed Windows, macOS or Linux installers. [Release gates](docs/RELEASE.md).

## Troubleshooting

Unsupported host: use Node.js on x64/arm64 Windows/macOS/Linux. Signature failure: confirm the manifest, expected key, product and platform. No stable release: check published assets in the allowed repository. Do not disable verification to bypass a failure. [More details](docs/TESTING.md).

Designed by Justin Levesque-Welsch.

[Legal](https://github.com/BareBones-Projects/legal-page)

© 2026 BareBones Projects®. All rights reserved. Client logos, brand marks, and featured project deliverables remain the property of their respective owners.
