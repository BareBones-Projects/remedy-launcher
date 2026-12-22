## Unreleased — Remedy Browser migration
- Catalog and release lookups target the renamed repository. Accept exact legacy signed manifests and bridge contract during transition.

# Changelog

## Unreleased — shared UI review
- Shared Remedy Browser design tokens, dark/light switch, Night Light, product detail cards, download pop-down and managed inventory.
- Native installation and system-wide inventory remain pending.

## 0.11.0-alpha.1 · Review build

- Integrated the final white REMEDY mark in the launcher and standalone website.
- Added the loopback API, live download dock, queue controls and file verification.
- Added an offline user install guide, signed-release staging and update checks.
- Added a local support draft and a searchable website section.

## 0.10.3-alpha.1
- Implemented the approved Midnight Blue 01 desktop-shell browser theme, keyboard search, navigation filters and local SVG assets.
- Added local-only `npm run preview` server, negative-path tests and UI acceptance documentation.
- Added grouped, image-backed BareBones project-directory cards with external repository links.
- Added explicit link-only disclosure, free-tools link and legal footer link.
- Reworked README and security policy and split engineering/release details into dedicated documents.
- Added docs-integrity and cross-platform verification workflows and safer manifest negative tests.
- Signed managed file staging, hash verification, consent and rollback are existing experimental work in PR #13, not a native installer.
- No native distributable has been declared verified.

BareBones Projects, Designed by: Justin Levesque-Welsch.

Remedy Browser v0.11.0 uses the canonical `remedybrowser://` launch protocol and `remedy-browser://` local pages. Public preview still does not install or execute software. Native and authenticated private-repository release retrieval require review.
