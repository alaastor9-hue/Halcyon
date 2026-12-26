// Меню правой кнопки и перевод
const { app, Menu, clipboard, ipcMain, net, shell } = require('electron');
const EN = require('./i18n');
let lang = 'ru';
const localize = list => list.map(i => ({ ...i, label: lang === 'ru' ? i.label : EN[i.label] ?? i.label, submenu: i.submenu && localize(i.submenu) }));
const LANGS = { ru: 'Русский', en: 'Английский', de: 'Немецкий', fr: 'Французский', es: 'Испанский', 'zh-CN': 'Китайский', ja: 'Японский', kk: 'Казахский', uk: 'Украинский' };

module.exports = (getWin, ui) => {
  app.on('web-contents-created', (_, wc) => {
    if (wc.getType() !== 'webview') return;
    wc.on('context-menu', (_, p) => {
      const web = u => /^https?:/.test(u), text = p.selectionText.trim();
      const item = (label, click, enabled = true) => ({ label, click, enabled });
      const line = { type: 'separator' }, menu = [];
      if (web(p.linkURL)) menu.push(item('Открыть ссылку в новой вкладке', () => ui('open', p.linkURL)),
        item('Копировать ссылку', () => clipboard.writeText(p.linkURL)), line);
      if (p.mediaType === 'image') menu.push(item('Сохранить картинку как…', () => wc.downloadURL(p.srcURL)),
        item('Копировать картинку', () => wc.copyImageAt(p.x, p.y)),
        item('Копировать адрес картинки', () => clipboard.writeText(p.srcURL)), line);
      if (p.isEditable) menu.push(item('Вырезать', () => wc.cut(), p.editFlags.canCut),
        item('Копировать', () => wc.copy(), p.editFlags.canCopy), item('Вставить', () => wc.paste(), p.editFlags.canPaste),
        item('Выделить всё', () => wc.selectAll()), line);
      else if (text) menu.push(item('Копировать', () => wc.copy()));
      if (text) menu.push({ label: 'Перевести на', submenu: Object.entries(LANGS).map(([lang, name]) =>
        item(name, () => ui('translate', { text: text.slice(0, 2000), lang }))) }, line);
      const url = web(p.linkURL) ? p.linkURL : wc.getURL();
      if (web(url)) {
        const u = encodeURIComponent(url);
        menu.push({ label: 'Поделиться', submenu: [
          item('Копировать ссылку', () => clipboard.writeText(url)),
          item('Telegram', () => ui('open', 'https://t.me/share/url?url=' + u)),
          item('WhatsApp', () => ui('open', 'https://wa.me/?text=' + u)),
          item('ВКонтакте', () => ui('open', 'https://vk.com/share.php?url=' + u)),
          item('По почте', () => shell.openExternal('mailto:?body=' + u))] }, line);
      }
      menu.push(item('Назад', () => wc.goBack(), wc.canGoBack()), item('Вперёд', () => wc.goForward(), wc.canGoForward()),
        item('Обновить', () => wc.reload()), item('Добавить в избранное', () => ui('fav')), item('Видео в отдельном окне', () => ui('pip')), line,
        item('Посмотреть код', () => wc.inspectElement(p.x, p.y)));
      Menu.buildFromTemplate(localize(menu)).popup({ window: getWin() });
    });
  });
  ipcMain.handle('cfg:lang', (e, l) => { lang = l === 'ru' ? 'ru' : 'en'; });
  ipcMain.handle('tr:go', async (e, text, lang) => {
    if (e.sender !== getWin().webContents || !LANGS[lang]) return null;
    try {
      const r = await net.fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&dt=t&tl=' + lang + '&q=' + encodeURIComponent(text));
      return (await r.json())[0].map(x => x[0]).join('');
    } catch { return null; }
  });
};
