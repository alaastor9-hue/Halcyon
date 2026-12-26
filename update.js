// Проверка новых версий в GitHub Releases
const { app, dialog } = require('electron');

module.exports = getWin => {
  if (!app.isPackaged || process.env.PORTABLE_EXECUTABLE_DIR) return;
  const { autoUpdater } = require('electron-updater');
  autoUpdater.autoDownload = false;
  let busy = false;
  const ask = async (message, yes) => (await dialog.showMessageBox(getWin(), {
    title: 'Обновление Halcyon', message, buttons: [yes, 'Позже'], cancelId: 1 })).response === 0;
  autoUpdater.on('update-available', async info => {
    if (busy) return;
    busy = true;
    if (await ask(`Доступна версия ${info.version}. Обновить сейчас?`, 'Обновить')) autoUpdater.downloadUpdate().catch(() => busy = false);
    else busy = false;
  });
  autoUpdater.on('update-downloaded', async () => {
    if (await ask('Обновление скачано. Перезапустить браузер?', 'Перезапустить')) autoUpdater.quitAndInstall();
  });
  autoUpdater.on('error', e => { busy = false; console.error(e); });
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  check(); setInterval(check, 4 * 3600 * 1000);
};
