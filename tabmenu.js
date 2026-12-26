// Меню правой кнопки по вкладке
const { ipcMain, Menu, BrowserWindow, clipboard } = require('electron');
module.exports = (fromUI, openWindow) => ipcMain.handle('tab:menu', (e, s) => new Promise(done => {
  if (!fromUI(e)) return done(null);
  let choice = null;
  const item = (label, action, enabled = true) => ({ label, enabled, click: () => choice = action });
  const line = { type: 'separator' };
  Menu.buildFromTemplate([
    { label: 'Открыть в новом окне', enabled: /^https?:/.test(s.url), click: () => openWindow(s.url) },
    item('Дублировать', ['dup']), item('Обновить', ['reload']),
    item(s.pinned ? 'Открепить' : 'Закрепить', ['pin']), item(s.muted ? 'Включить звук' : 'Выключить звук', ['mute']), line,
    { label: 'Добавить в папку', submenu: [item('Новая папка', ['folder']), ...s.folders.map(f => item(String(f.name), ['folder', f.id]))] },
    item('Убрать из папки', ['unfolder'], s.inFolder), line,
    item('В избранное', ['fav']), { label: 'Копировать адрес', click: () => clipboard.writeText(s.url) },
    item('Вернуть закрытую вкладку', ['restore']), line,
    item('Закрыть другие', ['others']), item('Закрыть все ниже / правее', ['after']), item('Закрыть', ['close'])
  ]).popup({ window: BrowserWindow.fromWebContents(e.sender), callback: () => setTimeout(() => done(choice)) });
}));
