'use strict';
/**
 * Paangu for Windows: paangu.co.ke in its own window, with its own icon, shortcuts and updates.
 * Paangu itself is NOT inside this program. It is loaded from the website, so every Paangu update reaches the PC at once.
 * There are no keys, passwords or customer data in this program.
 */
const { app, BrowserWindow, ipcMain, shell, dialog, session, screen, Menu } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { isAllowed, isExternal, startUrl, visibleBounds } = require('./lib/links');

const START = startUrl(process.env.PAANGU_URL);
const OFFLINE = path.join(__dirname, 'offline.html');
const dataDir = () => app.getPath('userData');

function log(line) {
  try { fs.appendFileSync(path.join(dataDir(), 'desktop.log'), `${new Date().toISOString()} ${line}\n`); } catch { /* the log is a help, never a need */ }
}
function readJson(file, fallback) { try { return JSON.parse(fs.readFileSync(path.join(dataDir(), file), 'utf8')); } catch { return fallback; } }
function writeJson(file, v) { try { fs.writeFileSync(path.join(dataDir(), file), JSON.stringify(v)); } catch { /* ignore */ } }

const allowed = (url) => isAllowed(url, START);
const openOutside = (url) => { if (isExternal(url)) shell.openExternal(url).catch((e) => log(`could not open a link: ${e && e.message}`)); };
const webPreferences = { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false };

let win = null;

// one Paangu window at a time
if (!app.requestSingleInstanceLock()) { app.quit(); } else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
}

/** Rules every Paangu window follows, also the ones Paangu opens itself (a receipt or a PDF). */
function guard(contents) {
  contents.on('will-navigate', (e, url) => {
    if (allowed(url)) return;
    e.preventDefault();
    openOutside(url);
  });
  contents.setWindowOpenHandler(({ url }) => {
    if (url === '' || url === 'about:blank' || allowed(url)) {
      return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true, icon: path.join(__dirname, 'build', 'icon.ico'), webPreferences } };
    }
    openOutside(url);
    return { action: 'deny' };
  });
  contents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    const w = BrowserWindow.fromWebContents(contents);
    const key = i.key.toLowerCase();
    const zoom = (z) => { contents.setZoomLevel(Math.max(-3, Math.min(4, z))); e.preventDefault(); };
    if (key === 'f11' && w) { w.setFullScreen(!w.isFullScreen()); e.preventDefault(); }
    else if (key === 'f5' || (i.control && key === 'r')) { if (contents === (win && win.webContents)) reload(); else contents.reload(); e.preventDefault(); }
    else if (i.control && (key === '+' || key === '=')) zoom(contents.getZoomLevel() + 0.5);
    else if (i.control && key === '-') zoom(contents.getZoomLevel() - 0.5);
    else if (i.control && key === '0') zoom(0);
    else if (i.alt && key === 'arrowleft') { if (contents.navigationHistory.canGoBack()) contents.navigationHistory.goBack(); e.preventDefault(); }
  });
  // right-click: cut, copy and paste
  contents.on('context-menu', (_e, p) => {
    const items = [];
    if (p.isEditable) items.push({ role: 'cut', enabled: p.editFlags.canCut });
    if (p.isEditable || p.selectionText) items.push({ role: 'copy', enabled: p.editFlags.canCopy });
    if (p.isEditable) items.push({ role: 'paste', enabled: p.editFlags.canPaste });
    if (items.length) Menu.buildFromTemplate(items).popup();
  });
}

/** Loads the page again; from the "no internet" page it opens Paangu itself. */
function reload() {
  if (!win) return;
  if (win.webContents.getURL().startsWith('file:')) win.loadURL(START).catch(() => undefined);
  else win.webContents.reload();
}

function createWindow() {
  const st = readJson('window.json', {});
  const b = visibleBounds(st, screen.getAllDisplays().map((d) => d.workArea));
  win = new BrowserWindow({
    ...b, minWidth: 420, minHeight: 560, title: 'Paangu', backgroundColor: '#ffffff', show: false, autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.ico'), webPreferences,
  });
  if (st.max !== false) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('close', () => writeJson('window.json', { ...win.getNormalBounds(), max: win.isMaximized() }));
  win.on('closed', () => { win = null; });
  win.webContents.on('did-fail-load', (_e, code, desc, url, isMain) => {
    if (!isMain || code === -3) return;   // -3: cancelled by a new navigation
    log(`load failed ${code} ${desc}`);
    win.loadFile(OFFLINE).catch(() => undefined);
  });
  // the server is restarting (for example during an update): show our page, it tries again by itself
  win.webContents.on('did-navigate', (_e, url, status) => {
    if (status >= 500 && allowed(url)) { log(`server answered ${status}`); win.loadFile(OFFLINE).catch(() => undefined); }
  });
  win.loadURL(START).catch(() => undefined);
}

function secure() {
  const ok = new Set(['media', 'clipboard-read', 'clipboard-sanitized-write', 'notifications', 'fullscreen', 'geolocation']);
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(ok.has(permission) && allowed(wc.getURL())));
  session.defaultSession.setPermissionCheckHandler((wc, permission, origin) => ok.has(permission) && allowed(origin || (wc && wc.getURL()) || ''));
  app.on('web-contents-created', (_e, contents) => guard(contents));
}

function ipc() {
  const trusted = (e) => {
    const url = (e.senderFrame && e.senderFrame.url) || '';
    return allowed(url) || (url.startsWith('file:') && url.endsWith('/offline.html'));
  };
  ipcMain.handle('app:info', (e) => { if (!trusted(e)) throw new Error('Not allowed.'); return { app: 'Paangu Desktop', version: app.getVersion(), arch: process.arch }; });
  ipcMain.handle('app:retry', (e) => { if (!trusted(e)) throw new Error('Not allowed.'); if (win) win.loadURL(START).catch(() => undefined); return true; });
}

// ---- updates: found and downloaded quietly; the person chooses "Restart now" or "Later" (then it installs when Paangu is closed) ----
function setupUpdates() {
  if (!app.isPackaged) return;
  try {
    const { autoUpdater } = require('electron-updater');
    autoUpdater.logger = { info: (m) => log(`updater ${m}`), warn: (m) => log(`updater warn ${m}`), error: (m) => log(`updater error ${m}`), debug: () => undefined };
    let asked = false;
    autoUpdater.on('update-downloaded', async (info) => {
      if (asked) return;
      asked = true;
      const opts = {
        type: 'info', title: 'Paangu update', message: `Paangu for Windows ${info.version} is ready`,
        detail: 'Save what you are typing first. If you choose Later, it installs when you close Paangu.',
        buttons: ['Restart now', 'Later'], defaultId: 0, cancelId: 1, noLink: true,
      };
      const r = win ? await dialog.showMessageBox(win, opts) : await dialog.showMessageBox(opts);
      if (r.response === 0) autoUpdater.quitAndInstall(false, true);
    });
    const check = () => autoUpdater.checkForUpdates().catch((e) => log(`update check failed: ${e && e.message}`));
    setTimeout(check, 20_000);
    setInterval(check, 4 * 60 * 60 * 1000);
  } catch (err) { log(`updates not available: ${err && err.message}`); }
}

app.setAppUserModelId('ke.co.cpteknologys.paangu.desktop');
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  secure(); ipc(); createWindow(); setupUpdates();
});
app.on('window-all-closed', () => app.quit());
