# Install Remedy Launcher

This guide covers the Node.js launcher, its local interface and removal. For signed release files, see [Managed installation](docs/MANAGED_INSTALL.md).

## Start without installing

Use Node.js 22 or 24 with npm and the complete source folder. The project has no third-party runtime dependencies.

```sh
npm run check
npm test
npm run preview
```

Open [the local launcher](http://127.0.0.1:8765/) on the same computer. Keep the terminal open. Use Ctrl+C to close the service. If the port is busy, use `npm run preview -- --port 8766` and the new address printed by the service.

## Install the CLI for your account

Use the supplied `remedy-launcher-0.11.0-alpha.1.tgz` or run `npm pack` inside the source folder to produce one. The npm archive is unsigned. Check the SHA-256 against the accompanying checksum list before installing it. Use your own account, without sudo.

### Linux and macOS

Run from the directory containing the archive.

```sh
npm install --global --prefix "$HOME/.local" --offline --ignore-scripts --no-audit --no-fund ./remedy-launcher-0.11.0-alpha.1.tgz
"$HOME/.local/bin/remedy-launcher" status
"$HOME/.local/bin/remedy-launcher" serve
```

The same commands apply to Arch, Omarchy, Fedora, Kali and Mint with Node.js and npm installed. Use the full paths if your shell does not include `$HOME/.local/bin`. To remove the two commands, stop the service and run

```sh
npm uninstall --global --prefix "$HOME/.local" --offline --ignore-scripts --no-audit remedy-launcher
```

### Windows PowerShell

```powershell
$prefix = Join-Path $env:LOCALAPPDATA 'RemedyCLI'
npm.cmd install --global --prefix $prefix --offline --ignore-scripts --no-audit --no-fund .\remedy-launcher-0.11.0-alpha.1.tgz
& (Join-Path $prefix 'remedy-launcher.cmd') serve
```

Remove with `npm.cmd uninstall --global --prefix $prefix --offline --ignore-scripts --no-audit remedy-launcher` in the same PowerShell session. Removal leaves saved downloads, managed versions and user data in place.

## First download

1. Select **Downloads**. Choose **Prepare** beside Project catalog, Installation guide or OpenAPI definition.
2. Wait for **Verified**, then choose **Save file**. The browser handles the final destination. These three references are bundled with the launcher.
3. If an approved release is configured, use **Download** for the file. Pause and resume stay within the same server session. Retry starts over. Inspect the SHA-256 before staging.

The package installs local commands. It does not create a desktop service, run staged files, or require an OS installer. The packaging format displayed in Downloads is a target, not a release listing.

BAREBONES PROJECTS® · CULTURE BY CONCEPT

© 2026 BareBones Projects®. All rights reserved. Client logos, brand marks, and featured project deliverables remain the property of their respective owners.
