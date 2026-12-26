// Блокировщик рекламы и расширения
const { app, ipcMain, session, dialog } = require('electron');
const fs = require('fs'), path = require('path');
const HOSTS = `doubleclick.net googlesyndication.com googleadservices.com google-analytics.com googletagservices.com adservice.google.com
adnxs.com adsrvr.org amazon-adsystem.com criteo.com criteo.net taboola.com outbrain.com mgid.com pubmatic.com rubiconproject.com openx.net
casalemedia.com smartadserver.com adform.net scorecardresearch.com hotjar.com popads.net propellerads.com adsterra.com exoclick.com
an.yandex.ru mc.yandex.ru yandexadexchange.net ad.mail.ru adriver.ru adfox.ru begun.ru marketgid.com`.split(/\s+/);
const CSS = `.adsbygoogle,[id^="div-gpt-ad"],[id^="google_ads_"],[id^="yandex_rtb"],[class^="adfox"],.ad-banner,.ad-slot,
.advertisement,iframe[src*="doubleclick.net"],[id^="taboola-"],.OUTBRAIN{display:none!important}`;

module.exports = fromUI => {
  const file = path.join(app.getPath('userData'), 'settings.json');
  let cfg = { adblock: true, ext: [] };
  try { Object.assign(cfg, JSON.parse(fs.readFileSync(file, 'utf8'))); } catch {}
  const save = () => fs.writeFileSync(file, JSON.stringify(cfg));
  // Свои домены: filters.txt в папке данных, по одному на строку
  const own = path.join(app.getPath('userData'), 'filters.txt');
  const blocked = new Set(HOSTS);
  try { fs.readFileSync(own, 'utf8').split(/\r?\n/).forEach(l => l.trim() && blocked.add(l.trim())); } catch {}
  const isAd = host => { for (let p = host.split('.'); p.length > 1; p.shift()) if (blocked.has(p.join('.'))) return true; return false; };

  const ses = session.fromPartition('persist:web');
  ses.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (d, cb) =>
    cb({ cancel: cfg.adblock && d.resourceType !== 'mainFrame' && isAd(new URL(d.url).hostname) }));
  app.on('web-contents-created', (_, wc) => {
    if (wc.getType() === 'webview') wc.on('dom-ready', () => cfg.adblock && wc.insertCSS(CSS));
  });

  const load = async dir => (ses.extensions || ses).loadExtension(dir);
  cfg.ext.forEach(d => load(d).catch(console.error));
  const handle = (name, fn) => ipcMain.handle(name, (e, ...a) => fromUI(e) ? fn(...a) : null);
  handle('cfg:get', () => cfg);
  handle('cfg:adblock', v => { cfg.adblock = !!v; save(); });
  handle('ext:add', async () => {
    const r = await dialog.showOpenDialog({ properties: ['openDirectory'], title: 'Папка с manifest.json' });
    if (r.canceled) return '';
    const dir = r.filePaths[0];
    try { await load(dir); } catch (e) { return 'Не удалось загрузить: ' + e.message; }
    if (!cfg.ext.includes(dir)) cfg.ext.push(dir);
    save(); return 'Расширение добавлено. Обновите страницу.';
  });
  handle('ext:del', dir => { cfg.ext = cfg.ext.filter(d => d !== dir); save(); });
};
