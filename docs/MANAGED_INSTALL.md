# Signed managed files

The manager stores a single authenticated Remedy Launcher file per version under `~/.remedy-launcher/managed/versions`. It maintains active and previous version keys. It never invokes an installer, elevates privileges or changes OS packages.

## Before you begin

Use a signed JSON envelope as specified in [Installer design](INSTALLER_DESIGN.md). The keys file is a JSON object mapping approved key IDs to PEM Ed25519 public keys. Obtain the public key independently and check it with the maintainer. The CLI cannot verify your trust decision. No production key or release is bundled.

## Download a signed release

```sh
remedy-launcher serve --manifest ./release.json --keys ./trusted-keys.json --channel stable
```

Open Downloads. The manager uses the signed version as the exact GitHub tag and the signed filename as the release asset. It fetches only from the Remedy Launcher release path and follows at most three redirects to GitHub’s asset host. No arbitrary URLs, paths or key material are accepted through the browser. To test with a file already on disk, append `--artifact ./remedy.bin` using the exact name in the signed manifest.

One transfer runs at a time. The 2 GiB maximum applies to managed downloads. After 60 seconds without data, retry the transfer. If a server ignores a resume range, retry from zero. Reference checksums compare against the bundled originals. A signed release must also match the selected channel, platform, architecture and trusted signature. **Stage file** requires a second confirmation. Staging checks the copied bytes again before it changes the active version.

## Manage a verified local file from source

```sh
npm run manage -- status
npm run manage -- install --manifest ./release.json --keys ./trusted-keys.json --artifact ./remedy.bin --channel stable --yes
npm run manage -- update --manifest ./new-release.json --keys ./trusted-keys.json --artifact ./remedy.bin --channel stable --yes
npm run manage -- rollback --yes
npm run manage -- uninstall --yes
```

Supply the actual release files when running these examples. The commands also work as `remedy-manage` after [installing the CLI](../INSTALLATION.md). Use `--root` for an isolated test location. Stable is the default. Select beta or nightly explicitly. A newer managed version must match the active channel and platform. Rollback checks the local receipt and stored file and swaps the active and previous keys. Those local receipts depend on the integrity of the user account. Uninstall removes the active version only.

If a write is interrupted, inspect the version state before recovery. A leftover `.install.lock` prevents concurrent modifications. Preserve the store and confirm no process is writing before removing a stale lock. There is no automatic crash recovery.

BAREBONES PROJECTS® · CULTURE BY CONCEPT

© 2026 BareBones Projects®. All rights reserved. Client logos, brand marks, and featured project deliverables remain the property of their respective owners.
