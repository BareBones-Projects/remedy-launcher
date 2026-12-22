# Remedy Launcher | shared Remedy Browser visual system
Description: Current approved visual direction and implementation notes.

The December nine-reference review supersedes Midnight Blue 01. Keep the approved Remedy logo. The new system is shared with Browser: `public/themes/shared-ui.css` and `night-light.js`. The launcher-specific layout is `public/style.css`; product catalog and local-service interactions remain independent.

- Dark #101010 / #191919 / #262626; light #FAFAFA / #FFFFFF / #E5E5E5. Neon #DFFF00 is the brand glow, not the whole page.
- Sidebar uses a slim active marker and icon glow. Non-home views use the shared directional depth; homepage hero reacts subtly to the cursor.
- Project cards open an original floating detail dialog with direct source and release links. No third-party design artwork is bundled.
- The top notification panel and Downloads dock read real queue state; Installed lists Remedy-managed staged files only.
- Appearance is persisted locally; reduced-motion disables animation. Night Light is a decorative single-line caret companion, not an AI integration.

See [the nine-reference review](UI_REFERENCE_REVIEW.md) for the complete audit and gaps.

## Review
```sh
npm run check
npm test
npm run preview
```
Open http://127.0.0.1:8765/ on a modern browser. Compare dark and light, narrow and wide layouts, product dialog focus and Escape handling, download offline/active state, and installed empty/active state. Native system installation and automatic updates are not available. Do not infer native install success from a staged file.

BareBones Projects, Designed by: Justin Levesque-Welsch.
