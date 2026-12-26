# Paangu for Windows

Opens paangu.co.ke in its own window on a Windows PC, with a desktop shortcut and automatic updates.
Paangu itself is not in this program, so Paangu updates reach every PC at once. There are no keys or customer data here.

- **Paangu-Setup.exe**: 64-bit Windows 10 or 11 (almost every PC)
- **Paangu-Setup-32bit.exe**: 32-bit Windows 10 (older PCs)

Download from https://cptecknologys.co.ke/download/paangu/windows/

## Release a new version
Raise `version` in `package.json`, commit and push. GitHub builds both installers and puts them in Releases.
Installed copies update themselves.

## 32-bit
Electron 43 is the last version with 32-bit Windows. Do not move `electron` to 44 or later while the 32-bit installer is offered.
