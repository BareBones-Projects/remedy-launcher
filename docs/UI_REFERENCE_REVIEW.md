# Remedy Browser + Launcher | nine-reference review
Description: Shared visual system, implementation audit and outstanding approval gates.
![Remedy Browser](../assets/social-preview.svg)

Date: 2026-12-16 · BAREBONES PROJECTS® · CULTURE BY CONCEPT

The two apps use byte-identical `themes/shared-ui.css` and `themes/night-light.js` (Browser: `src/themes/`; Remedy: `public/themes/`). Product-specific layout and privileged actions stay separate. The latest nine-image direction replaces the older teal/blue UI palette, not the product logos. References inspire the material, spacing and interaction style; artwork and cards are original, not copies of third-party brands.

| Ref | Intent | Source implementation | Remaining |
| --- | --- | --- | --- |
| 1 | Minimal off-black navigation and selected glow | Browser vertical expandable rail, fixed brand, neon active tab; Remedy sidebar with matching glow | Native window visual / keyboard QA; remote website favicon fetching is not implemented (safe embedded favicon or initials) |
| 2 | Dark floating product detail card | Remedy accessible native dialog, grayscale cover, offset icon, source and release links | Final project artwork and screenshot approval; Browser has no product catalog by design |
| 3 | Light variant | Both apps persist dark/light choice; same tokens drive dialog and browser | Color contrast / render QA on target displays |
| 4 | Directional depth, non-home editor/page backgrounds | Shared off-black work-surface and six-layer shadow; native settings and editor panels; Remedy non-home views | Theme inside actual remote websites must remain untouched; standalone code editor not shipped |
| 5 | Premium dashboard cards | Remedy catalog grid, layered surfaces, raised cards, compact status/action area | Product-specific approved artwork and richer promotional layout |
| 6 | Download pop-down and installed inventory | Remedy live existing /api/v1/downloads and /installation; Browser Electron session byte events and downloads panel | Full system OS inventory, package installation and browser download pause/resume controls not shipped |
| 7 | Style and color controls | Browser editor display text color/size and appearance settings; Remedy theme settings | Complete editor style inspector, unified code editor and stored per-document styles |
| 8 | Compact formatting toolbar | Browser actual Markdown heading, bold, italic, strike, list, quote, inline code, divider, table, local .md and .txt source saving | Preview, scan modes, templates, vault picker, PDF, images, links, selection actions and Obsidian integration |
| 9 | Neon Night Light in searches/chats | Shared caret companion in browser URL, new tab, Remedy search; orbit slow 24s, optional glow, native caret retained | ChatGPT/Codex panels and multiline/bidirectional/IME custom glow; native caret remains usable |

## Theme rules

Dark: #101010 background, #191919 panel, #262626 control, #FAFAFA text. Light: #FAFAFA background, #FFFFFF panel, #E5E5E5 control, #151515 text. Brand neon: #DFFF00; light mode uses a darker focus/text accent for contrast. Shared CSS is the only common visual contract. Preserve the six-layer shadow and reduced-motion/forced-colors fallback. Night Light follows collapsed LTR ASCII selections only; non-ASCII, IME and range selection use the native caret alone. Search text is never transmitted by this effect.

## Verification

Run `npm run check && npm test` in each checkout. Compare the shared CSS and JS using `sha256sum`. Review Remedy at the local preview URL and Browser via `npm start`. Test 1440×900, 800×560, light/dark, reduced-motion, keyboard navigation, new tab, settings save, a locally controlled benign download, Markdown save/cancel and product modal focus restoration. Visual verification and signed OS package smoke tests are pending; static/unit checks alone do not establish runtime quality.

© 2026 BareBones Projects®. All rights reserved. Client logos, brand marks, and featured project deliverables remain the property of their respective owners.
