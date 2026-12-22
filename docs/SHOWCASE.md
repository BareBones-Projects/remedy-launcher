# Remedy Launcher website section

Build a self-contained page for the existing BareBones site’s `/remedy-launcher/` route.

```sh
npm run showcase
```

Open `dist/remedy-launcher/index.html` directly. The generator embeds the original white logo, package version and repository catalog. The generator also embeds the shared UI tokens and Night Light; the public showcase stays dark and never calls the local API. Edit copy in `showcase/index.html`. Keep the portal independent of the local API.

For integration, copy the generated `remedy-launcher` directory into the complete site publish folder. Include a link such as `<a href="/remedy-launcher/">Remedy Launcher</a>` in the Tools directory. Review the full site in a draft deployment. A manual upload of only this subdirectory would replace other pages.

Check both mobile and desktop layouts. Search for Remedy Browser, export the JSON catalog and expand the help entries. Before publishing, make sure the clone command points at the branch containing this build. The public page has no installer download, support form submission or access to a visitor’s local launcher.

BAREBONES PROJECTS® · CULTURE BY CONCEPT

© 2026 BareBones Projects®. All rights reserved. Client logos, brand marks, and featured project deliverables remain the property of their respective owners.
