// Пароли под мастер-паролем. Все проверки здесь, а не в окне
const { app, ipcMain, dialog, safeStorage } = require('electron');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
module.exports = ({ load, save, canEncrypt, fromUI, getWin }) => {
  const file = path.join(app.getPath('userData'), 'master.json');
  const read = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
  const hash = (p, salt) => crypto.scryptSync(String(p), salt, 32);
  let until = 0, failed = 0;
  const check = async p => {
    const m = read(), ok = !!m && crypto.timingSafeEqual(hash(p, m.salt), Buffer.from(m.hash, 'hex'));
    if (!ok) await new Promise(r => setTimeout(r, Math.min(++failed, 10) * 500)); else failed = 0;
    return ok;
  };
  const open = () => Date.now() < until;
  const touch = () => until = Date.now() + 15 * 60000;
  const plain = c => safeStorage.decryptString(Buffer.from(c.pass, 'base64'));
  const handle = (name, fn) => ipcMain.handle('pw:' + name, (e, ...a) => fromUI(e) ? fn(...a) : null);
  const guarded = (name, fn) => handle(name, (...a) => { if (!open()) return null; touch(); return fn(...a); });

  handle('state', () => ({ set: !!read(), open: open() }));
  handle('unlock', async p => {
    if (!read()) {
      if (String(p).length < 6) return false;
      const salt = crypto.randomBytes(16).toString('hex');
      fs.writeFileSync(file, JSON.stringify({ salt, hash: hash(p, salt).toString('hex') }), { mode: 0o600 });
    } else if (!await check(p)) return false;
    touch(); return true;
  });
  guarded('list', () => load().map(({ origin, user }) => ({ origin, user })));
  guarded('show', async (o, u, p) => {
    const c = load().find(x => x.origin === o && x.user === u);
    return c && await check(p) ? plain(c) : null;
  });
  guarded('del', (o, u) => save(load().filter(x => !(x.origin === o && x.user === u))));
  const csv = [{ name: 'CSV', extensions: ['csv'] }];
  const q = s => `"${String(s).replace(/"/g, '""')}"`;
  guarded('export', async p => {
    if (!await check(p)) return 'Неверный пароль';
    const r = await dialog.showSaveDialog(getWin(), { defaultPath: 'halcyon-passwords.csv', filters: csv });
    if (r.canceled) return '';
    fs.writeFileSync(r.filePath, ['name,url,username,password', ...load().map(c => [new URL(c.origin).host, c.origin, c.user, plain(c)].map(q).join(','))].join('\n'));
    return 'Сохранено. Файл не зашифрован: удалите его после переноса.';
  });
  guarded('import', async () => {
    if (!canEncrypt()) return 'Шифрование в системе недоступно';
    const r = await dialog.showOpenDialog(getWin(), { properties: ['openFile'], filters: csv });
    if (r.canceled) return '';
    const rows = [[]]; let cell = '', quoted = false;
    const text = fs.readFileSync(r.filePaths[0], 'utf8').replace(/^\uFEFF/, '');
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) { if (ch !== '"') cell += ch; else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else if (ch === '"') quoted = true;
      else if (ch === ',' || ch === '\n') { rows.at(-1).push(cell); cell = ''; if (ch === '\n') rows.push([]); }
      else if (ch !== '\r') cell += ch;
    }
    rows.at(-1).push(cell);
    const head = rows.shift().map(h => h.toLowerCase()), [iu, il, ip] = ['url', 'username', 'password'].map(h => head.indexOf(h));
    if (iu < 0 || il < 0 || ip < 0) return 'Нужны столбцы url, username, password';
    let list = load(), n = 0;
    for (const row of rows) try {
      const u = new URL(row[iu]);
      if (!/^https?:$/.test(u.protocol) || !row[ip]) continue;
      list = [{ origin: u.origin, user: row[il], pass: safeStorage.encryptString(row[ip]).toString('base64') }, ...list.filter(x => !(x.origin === u.origin && x.user === row[il]))];
      n++;
    } catch {}
    save(list); return 'Импортировано: ' + n;
  });
};
