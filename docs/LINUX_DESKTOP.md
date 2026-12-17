# Linux desktop source candidate
Description: Install the local launcher entry under your own account, without sudo.
Requires Node.js 22+, npm, xdg-open and a desktop session.
Run npm run check and npm test before npm install -g . (use a user-owned npm prefix).
Run remedy-desktop from a terminal. It opens a loopback-only API on an ephemeral port.
Optionally copy packaging/linux/remedy-launcher.desktop to ~/.local/share/applications/ and public/assets/remedy-mark.svg to ~/.local/share/icons/hicolor/scalable/apps/remedy-launcher.svg. Ensure the npm bin directory is on the desktop session PATH.
Closing the terminal stops the service. No native package execution or production signing is provided.
Artwork: public/assets/remedy-banner.svg and remedy-square.svg.
© 2026 BareBones Projects®. All rights reserved. Client logos, brand marks, and featured project deliverables remain the property of their respective owners.
