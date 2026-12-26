const { app, BrowserWindow, Menu, ipcMain, safeStorage, dialog, clipboard, session } = require('electron');
const fs = require('fs'), path = require('path');
let win;
app.setName('Halcyon');
app.setAppUserModelId('app.halcyon.browser');
// Сайты видят обычный Chromium, а не Electron
app.userAgentFallback = app.userAgentFallback.replace(/ (Electron|halcyon)\/\S+/gi, '');
// Ссылки из других программ открываются в уже запущенном браузере
const urlFrom = argv => argv.find(a => /^https?:\/\//i.test(a));
const first = app.requestSingleInstanceLock();
if (!first) app.quit();
app.on('second-instance', (_, argv) => {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.focus();
  const u = urlFrom(argv); if (u) ui('open', u);
});
const file = () => path.join(app.getPath('userData'), 'passwords.json');
const load = () => { try { return JSON.parse(fs.readFileSync(file(), 'utf8')); } catch { return []; } };
const save = d => fs.writeFileSync(file(), JSON.stringify(d), { mode: 0o600 });
const canEncrypt = () => safeStorage.isEncryptionAvailable() &&
  !(process.platform === 'linux' && safeStorage.getSelectedStorageBackend() === 'basic_text');
// Адрес берём из самого фрейма, а не из данных страницы
const originOf = e => { try { const u = new URL(e.senderFrame.url); return /^https?:$/.test(u.protocol) ? u.origin : null; } catch { return null; } };
const uis = new Set();
const fromUI = e => uis.has(e.sender);
function track(w) {
  uis.add(w.webContents);
  w.on('focus', () => win = w);
  w.on('closed', () => { if (win === w) win = BrowserWindow.getAllWindows()[0]; });
}
function openWindow(url) {
  const w = new BrowserWindow({ width: 1100, height: 750, title: 'Halcyon', icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'ui-preload.js'), webviewTag: true } });
  track(w); win = w;
  w.webContents.on('will-navigate', e => e.preventDefault());
  w.webContents.on('will-attach-webview', (_, prefs) => Object.assign(prefs, {
    preload: path.join(__dirname, 'page-preload.js'), nodeIntegration: false, contextIsolation: true, sandbox: true }));
  w.loadFile('index.html', { query: { open: url } });
}
const ui = (cmd, arg) => win.webContents.send('cmd', cmd, arg);

ipcMain.handle('creds:get', e => {
  const origin = originOf(e), c = load().find(x => x.origin === origin);
  return c && canEncrypt() ? { user: c.user, pass: safeStorage.decryptString(Buffer.from(c.pass, 'base64')) } : null;
});
let asking = false;
ipcMain.on('creds:offer', async (e, { user, pass }) => {
  const origin = originOf(e);
  if (!origin || !pass || asking || !canEncrypt()) return;
  const same = x => x.origin === origin && x.user === user;
  const old = load().find(same);
  if (old && safeStorage.decryptString(Buffer.from(old.pass, 'base64')) === pass) return;
  asking = true;
  const { response } = await dialog.showMessageBox(win, {
    message: `${old ? 'Обновить' : 'Сохранить'} пароль?`, detail: `${origin}\n${user}`,
    buttons: ['Сохранить', 'Не сейчас'], cancelId: 1
  });
  asking = false;
  if (response === 0) save([{ origin, user, pass: safeStorage.encryptString(pass).toString('base64') }, ...load().filter(x => !same(x))]);
});
app.on('web-contents-created', (_, wc) => {
  if (wc.getType() !== 'webview') return;
  wc.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) ui('open', url); return { action: 'deny' }; });
});

app.whenReady().then(() => {
  if (!first) return;
  const allowed = ['fullscreen', 'clipboard-sanitized-write'];
  session.fromPartition('persist:web').setPermissionRequestHandler((_, p, cb) => cb(allowed.includes(p)));
  const item = (label, accelerator, cmd) => ({ label, accelerator, click: () => ui(cmd) });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { label: 'Вкладка', submenu: [item('Новая', 'CmdOrCtrl+T', 'new'), item('Закрыть', 'CmdOrCtrl+W', 'close'),
      item('Адрес', 'CmdOrCtrl+L', 'focus'), item('Обновить', 'CmdOrCtrl+R', 'reload'), item('В избранное', 'CmdOrCtrl+D', 'fav'),
      item('Назад', 'Alt+Left', 'back'), item('Вперёд', 'Alt+Right', 'fwd'), item('Следующая', 'Ctrl+Tab', 'next'),
      item('Вернуть закрытую', 'CmdOrCtrl+Shift+T', 'restore')] },
    { role: 'editMenu' }
  ]));
  win = new BrowserWindow({ width: 1200, height: 800, title: 'Halcyon', icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'ui-preload.js'), webviewTag: true } });
  track(win);
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.on('will-attach-webview', (_, prefs) => Object.assign(prefs, {
    preload: path.join(__dirname, 'page-preload.js'), nodeIntegration: false, contextIsolation: true, sandbox: true
  }));
  require('./extra')(fromUI);
  require('./tabmenu')(fromUI, openWindow);
  require('./passwords')({ load, save, canEncrypt, fromUI, getWin: () => win });
  require('./menu')(() => win, ui);
  win.webContents.once('did-finish-load', () => { const u = urlFrom(process.argv); if (u) ui('open', u); });
  win.loadFile('index.html');
  require('./update')(() => win);
});
app.on('window-all-closed', () => app.quit());
