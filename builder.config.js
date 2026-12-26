'use strict';
// One installer per kind of Windows: WIN_ARCH=x64 (64-bit, the normal one) or WIN_ARCH=ia32 (32-bit, older PCs).
// Each kind has its own update list (latest.yml / latest-32bit.yml), so a 32-bit PC never receives the 64-bit file.
const arch = process.env.WIN_ARCH === 'ia32' ? 'ia32' : 'x64';
const is32 = arch === 'ia32';
module.exports = {
  appId: 'ke.co.cpteknologys.paangu.desktop',
  productName: 'Paangu',
  copyright: 'CpTecknologys',
  directories: { output: `dist/${arch}` },
  files: ['main.js', 'preload.js', 'offline.html', 'lib/**', 'build/icon.ico', 'build/logo.png', 'package.json'],
  win: { target: [{ target: 'nsis', arch: [arch] }], icon: 'build/icon.ico', artifactName: is32 ? 'Paangu-Setup-32bit.${ext}' : 'Paangu-Setup.${ext}' },
  nsis: { oneClick: true, perMachine: false, createDesktopShortcut: true, createStartMenuShortcut: true, shortcutName: 'Paangu', runAfterFinish: true },
  publish: [{ provider: 'github', owner: 'CMwabanza', repo: 'paangu-desktop', releaseType: 'release', ...(is32 ? { channel: 'latest-32bit' } : {}) }],
};
