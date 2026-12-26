// Избранное и окно перевода
let favs = read('favs', []);
function renderFavs() {
  localStorage.favs = JSON.stringify(favs);
  const items = favs.map((f, i) => el('div', { className: 'tab', title: f.url, onclick: () => { $('favs').classList.remove('open'); cur().view.src = f.url; } },
    el('span', { textContent: f.title }),
    el('button', { textContent: '×', onclick: e => { e.stopPropagation(); favs.splice(i, 1); renderFavs(); } })));
  $('favs').replaceChildren(
    el('button', { id: 'favbtn', textContent: `★ Избранное (${favs.length}) ▾`, onclick: () => $('favs').classList.toggle('open') }),
    el('div', { id: 'favlist' }, ...(items.length ? items : [el('p', { textContent: 'Нажмите ☆, чтобы сохранить сайт' })])));
}
function addFav() {
  const t = cur();
  if (!favs.some(f => f.url === t.url)) favs.push({ url: t.url, title: t.title });
  renderFavs();
}
$('star').onclick = addFav;
api.onCmd((c, a) => {
  if (c === 'fav') addFav();
  if (c === 'translate') {
    $('trsrc').textContent = a.text; $('trout').textContent = 'Перевожу…';
    if (!$('tr').open) $('tr').showModal();
    api.invoke('tr:go', a.text, a.lang).then(r => $('trout').textContent = r || 'Не удалось перевести. Проверьте интернет и повторите.');
  }
});
$('trcopy').onclick = () => navigator.clipboard.writeText($('trout').textContent);
renderFavs();

// Клик мимо окна (настройки, пароли, перевод) закрывает его
document.querySelectorAll('dialog').forEach(d => d.addEventListener('pointerdown', e => {
  const r = d.getBoundingClientRect();
  if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close();
}));
document.addEventListener('pointerdown', e => { if (!$('favs').contains(e.target)) $('favs').classList.remove('open'); });
$('views').addEventListener('focusin', () => $('favs').classList.remove('open'));
