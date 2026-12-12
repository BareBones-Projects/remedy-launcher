# Remedy Launcher visual theme: Midnight Blue 01

**Status:** approved visual direction, implemented as browser-preview UI, awaiting PR verification. This is not a native Windows/macOS/Linux launcher distribution.

## Design lock
Selected visual direction: the dark-blue Remedy Launcher desktop concept. Retain these core properties through alpha unless a new visual review approves changes.

| Token / component | Specification |
| --- | --- |
| Base background | `#030b14` |
| Panel background | `#081726` |
| Deep surface | `#0b1d30` |
| Accent blue | `#0788f9` |
| Cyan focus | `#42caff` |
| Text | `#edf6ff` |
| Typography | System UI / Inter fallback, large clear hero title, compact card metadata |
| Shell | 222px desktop sidebar, responsive icon rail on narrower widths |
| Hero | Local `hero-landscape.svg` and original 169 × 150 white `remedy-mark.svg`, no remote image dependencies |
| Cards | Raised navy panels, subtle cyan edge, title, description, external repository action |
| Bottom dock | Live download status and manager shortcut |

### Actual interactions
- Section navigation: Home, Library, Downloads, Repositories, Extensions, Tools, Themes, Settings.
- Search filters the 13 known repository cards; Ctrl/Cmd+K focuses search; Escape clears.
- Cards open the correct `BareBones-Projects` GitHub repository using safe external links.
- Folder selection only lists names and sizes in the user's browser; no file upload is made.
- The support form downloads a text draft for manual review. The Downloads view talks only to the local service.

### Not shipped
Automatic updates, arbitrary application launch, OS package installation, sign-in and privileged actions are unavailable. The manager can display the active managed file and offer a signed release when explicitly configured.

## Run for review
```sh
node --version
npm run check
npm test
npm run preview
# open http://127.0.0.1:8765/
```
Requires Node.js >=20 and a modern desktop browser. The preview server binds loopback only and accepts only the documented session actions.

## Acceptance checks
- At 1600×900, hero, sidebar, first project row and dock should be immediately visible.
- At 840px/540px breakpoints, navigation collapses into an icon rail; all 13 cards remain accessible.
- All cards remain keyboard-focusable and external links use `noopener noreferrer`.
- Search, filters, direct repository navigation and local folder preview work without external API calls.
- Reduce-motion preference disables visual transitions.
- The only footer legal control is a text link to the BareBones legal-page repository.
- CI tests must pass for the exact pull request commit; manual browser screenshots and native OS tests are separate release evidence.

BareBones Projects, Designed by: Justin Levesque-Welsch.
