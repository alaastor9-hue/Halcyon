const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const read = (k, d) => { try { return JSON.parse(localStorage[k]); } catch { return d; } };
const ENGINES = { Google: 'https://www.google.com/search?q=', Yahoo: 'https://search.yahoo.com/search?p=', DuckDuckGo: 'https://duckduckgo.com/?q=' };
const engine = () => ENGINES[localStorage.engine] ? localStorage.engine : 'DuckDuckGo';
const home = () => new URL(ENGINES[engine()]).origin + '/';
let closed = [];
// Дополнительное окно не трогает сохранённые вкладки основного
const solo = new URLSearchParams(location.search).get('open');
const COLORS = ['#d9534f', '#d98e04', '#3c9d5d', '#3b7dd8', '#8a5cc2'];
let tabs = [], groups = read('groups', []), active, seq = Date.now();
const cur = () => tabs.find(t => t.id === active);

function persist() {
  if (solo) return;
  groups = groups.filter(g => tabs.some(t => t.group === g.id));
  localStorage.groups = JSON.stringify(groups);
  localStorage.tabs = JSON.stringify(tabs.map(({ url, title, group, pinned }) => ({ url, title, group, pinned })));
}
function addTab(url = home(), group = null, title = 'Новая вкладка', activate = true) {
  const t = { id: ++seq, url, group, title };
  tabs.push(t);
  if (activate) { active = t.id; render(); }
}
// Страница создаётся только при открытии вкладки: быстрый старт и меньше памяти
function wake(t) {
  if (t.view) return;
  t.view = el('webview');
  t.view.setAttribute('partition', 'persist:web');
  t.view.setAttribute('allowpopups', '');
  t.view.src = t.url;
  t.view.addEventListener('page-title-updated', e => { t.title = e.title; render(); });
  for (const ev of ['did-navigate', 'did-navigate-in-page'])
    t.view.addEventListener(ev, e => { if (e.isMainFrame !== false) { t.url = e.url; render(); } });
  t.view.addEventListener('did-start-loading', () => { t.loading = true; render(); });
  t.view.addEventListener('did-stop-loading', () => { t.loading = false; render(); });
  t.view.addEventListener('did-fail-load', e => { if (e.isMainFrame && (e.errorCode === -106 || !navigator.onLine)) showGame(); });
  t.view.addEventListener('page-favicon-updated', e => { t.icon = e.favicons[0]; render(); });
  t.view.addEventListener('ipc-message', e => { if (e.channel === 'pip-end') endPip(t); });
  t.view.addEventListener('dom-ready', () => t.muted && t.view.setAudioMuted(true));
  $('views').append(t.view);
}
function closeTab(id, force) {
  const i = tabs.findIndex(t => t.id === id);
  if (i < 0 || (tabs[i].pinned && !force)) return;
  if (tabs[i].pip) { pipTab = null; $('pipbar').hidden = true; }
  closed.push(tabs[i].url); tabs[i].view?.remove(); tabs.splice(i, 1);
  if (!tabs.length) return addTab();
  if (active === id) active = tabs[Math.min(i, tabs.length - 1)].id;
  render();
}
// Перетащили вкладку на вкладку: объединяем в группу
function join(dragId, target) {
  const t = tabs.find(x => x.id === dragId);
  if (!t || t === target) return;
  if (!target.group) {
    target.group = ++seq;
    groups.push({ id: target.group, name: 'Группа', color: COLORS[groups.length % 5], open: true });
  }
  t.group = target.group; render();
}
function drop(node, fn) {
  node.ondragover = e => e.preventDefault();
  node.ondrop = e => { e.preventDefault(); e.stopPropagation(); fn(+e.dataTransfer.getData('text')); };
}
function tabNode(t) {
  const n = el('div', { className: 'tab' + (t.id === active ? ' on' : ''), draggable: true, title: t.url },
    t.icon ? el('img', { src: t.icon, className: 'fav', alt: '' }) : el('i', { className: 'fav', textContent: '🌐' }),
    el('span', { textContent: t.title }),
    t.pinned ? el('b', { textContent: '📌' }) : el('button', { textContent: '×', onclick: e => { e.stopPropagation(); closeTab(t.id); } }));
  n.oncontextmenu = e => { e.preventDefault(); tabMenu(t); };
  n.onauxclick = e => { if (e.button === 1) closeTab(t.id); };
  n.onclick = () => { active = t.id; render(); };
  n.ondragstart = e => e.dataTransfer.setData('text', t.id);
  drop(n, id => join(id, t));
  return n;
}
function groupNode(g) {
  const name = el('span', { textContent: (g.open ? '▾ ' : '▸ ') + g.name });
  const dot = el('i', { className: 'dot', title: 'Сменить цвет', onclick: e => { e.stopPropagation(); g.color = COLORS[(COLORS.indexOf(g.color) + 1) % 5]; render(); } });
  const edit = el('button', { textContent: '✎', title: 'Переименовать', onclick: e => {
    e.stopPropagation();
    const i = el('input', { value: g.name, onclick: ev => ev.stopPropagation() });
    i.onchange = i.onblur = () => { g.name = i.value || g.name; i.onblur = null; render(); };
    name.replaceWith(i); i.select();
  } });
  const un = el('button', { textContent: '×', title: 'Разгруппировать', onclick: e => { e.stopPropagation(); tabs.forEach(t => { if (t.group === g.id) t.group = null; }); render(); } });
  const head = el('div', { className: 'group', onclick: () => { g.open = !g.open; render(); } }, dot, name, edit, un);
  drop(head, id => { const t = tabs.find(x => x.id === id); if (t) t.group = g.id; render(); });
  const box = el('div', { className: 'box' }, head, ...(g.open ? tabs.filter(t => t.group === g.id && !t.pinned).map(tabNode) : []));
  box.style.setProperty('--c', g.color);
  return box;
}
function render() {
  const t = cur();
  if (t) { wake(t); t.used = Date.now(); }
  persist();
  document.querySelector('header').classList.toggle('loading', !!t?.loading);
  $('tabs').replaceChildren(...tabs.filter(t => t.pinned).map(tabNode), ...groups.map(groupNode), ...tabs.filter(t => !t.group && !t.pinned).map(tabNode));
  tabs.forEach(t => t.view?.classList.toggle('on', t.id === active));
  if (document.activeElement !== $('url')) $('url').value = cur()?.url || '';
}
drop($('tabs'), id => { const t = tabs.find(x => x.id === id); if (t) t.group = null; render(); });

$('url').onkeydown = e => {
  if (e.key !== 'Enter') return;
  const q = e.target.value.trim();
  const url = /^https?:\/\//i.test(q) ? q : /^(localhost(:\d+)?|[^\s/]+\.[^\s/]{2,})(\/\S*)?$/.test(q) ? 'https://' + q : ENGINES[engine()] + encodeURIComponent(q);
  e.target.blur(); cur().view.src = url;
};
$('back').onclick = () => cur().view.goBack();
$('fwd').onclick = () => cur().view.goForward();
$('reload').onclick = () => cur().view.reload();
$('home').onclick = () => cur().view.src = home();
$('url').onfocus = e => e.target.select();
// Неактивные 15 минут вкладки засыпают, кроме играющих звук
setInterval(() => tabs.forEach(t => {
  if (t.id === active || t.pip || !t.view || Date.now() - t.used < 900000) return;
  try { if (t.view.isCurrentlyAudible()) return; } catch {}
  t.view.remove(); t.view = null; t.loading = false;
}), 60000);
$('add').onclick = () => addTab();
api.onCmd((c, a) => ({ new: () => addTab(), open: () => addTab(a, cur().group), close: () => closeTab(active),
  focus: () => { $('url').focus(); $('url').select(); }, reload: () => cur().view.reload(),
  back: () => cur().view.goBack(), fwd: () => cur().view.goForward(),
  next: () => { active = tabs[(tabs.indexOf(cur()) + 1) % tabs.length].id; render(); },
  restore: () => closed.length && addTab(closed.pop()) })[c]?.());

const saved = read('tabs', []);
if (solo) { groups = []; addTab(solo); }
else saved.forEach(t => { addTab(t.url, t.group, t.title, false); tabs.at(-1).pinned = t.pinned; });
if (!solo && tabs.length) { active = tabs[0].id; render(); } else if (!solo) addTab();
