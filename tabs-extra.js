// Действия из меню вкладки
async function tabMenu(t) {
  const r = await api.invoke('tab:menu', { url: t.url, pinned: !!t.pinned, muted: !!t.muted, inFolder: !!t.group, folders: groups.map(({ id, name }) => ({ id, name })) });
  if (!r || !tabs.includes(t)) return;
  const [action, arg] = r;
  const closeMany = list => list.filter(x => x !== t && !x.pinned).forEach(x => closeTab(x.id));
  if (action === 'dup') addTab(t.url, t.group);
  if (action === 'reload') t.view?.reload();
  if (action === 'pin') t.pinned = !t.pinned;
  if (action === 'mute') { wake(t); t.muted = !t.muted; try { t.view.setAudioMuted(t.muted); } catch {} }
  if (action === 'folder') {
    let id = arg;
    if (!id) { id = Date.now(); groups.push({ id, name: 'Папка', color: COLORS[groups.length % 5], open: true }); }
    t.group = id;
  }
  if (action === 'unfolder') t.group = null;
  if (action === 'fav') { if (!favs.some(f => f.url === t.url)) favs.push({ url: t.url, title: t.title }); renderFavs(); }
  if (action === 'restore' && closed.length) addTab(closed.pop());
  if (action === 'others') { active = t.id; closeMany([...tabs]); }
  if (action === 'after') closeMany(tabs.slice(tabs.indexOf(t) + 1));
  if (action === 'close') closeTab(t.id, true);
  render();
}

// Видео в отдельном окне (картинка в картинке Chromium)
const PIP = `(() => {
  const v = [...document.querySelectorAll('video')].filter(v => v.readyState).sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0];
  if (!v) return false;
  const press = s => document.querySelector(s)?.click();
  const on = (name, fn) => { try { navigator.mediaSession.setActionHandler(name, fn); } catch {} };
  on('nexttrack', () => press('.ytp-next-button'));
  on('previoustrack', () => history.back());
  on('seekbackward', () => v.currentTime -= 10);
  on('seekforward', () => v.currentTime += 10);
  v.disablePictureInPicture = false;
  return v.requestPictureInPicture().then(() => true);
})()`;
let pipTab = null;
const inVideo = code => pipTab?.view?.executeJavaScript(`(() => { const v = document.pictureInPictureElement; if (v) { ${code} } })()`);
async function startPip() {
  const t = cur();
  const ok = await t.view.executeJavaScript(PIP, true).catch(() => false);
  if (!ok) return alert('На этой странице не найдено видео, доступное для отдельного окна. Сначала запустите ролик.');
  pipTab = t; t.pip = true; $('pipbar').hidden = false;
}
function endPip(t) {
  t.pip = false; pipTab = null; $('pipbar').hidden = true;
  active = t.id; $('radio').hidden = true; render();
}
$('pipbtn').onclick = startPip;
$('pipback').onclick = () => inVideo('v.currentTime -= 10');
$('pipfwd').onclick = () => inVideo('v.currentTime += 10');
$('pipvol').oninput = e => inVideo(`v.muted = false; v.volume = ${Number(e.target.value)}`);
api.onCmd(c => { if (c === 'pip') startPip(); });
