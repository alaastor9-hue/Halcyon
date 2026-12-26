// Вкладки слева или сверху. Ёлка и таймер остаются в боковой панели
function placeTabs() {
  const top = localStorage.tabpos === 'top';
  document.body.classList.toggle('toptabs', top);
  if (top) $('tabbar').prepend($('tabs'));
  else document.querySelector('aside').insertBefore($('tabs'), $('ny'));
  $('tabbar').hidden = !top;
}
$('tabpos').value = localStorage.tabpos || 'left';
$('tabpos').onchange = e => { localStorage.tabpos = e.target.value; placeTabs(); };
$('plus').onclick = () => { $('radio').hidden = true; hideGame(); addTab(); };
placeTabs();

// Тема одним файлом: цвета, градиент, прозрачность и картинка
$('texport').onclick = () => {
  const name = $('tname').value.trim() || 'Моя тема';
  const a = el('a', { download: name.replace(/[\\/:*?"<>|]/g, '_') + '.halcyon-theme.json',
    href: URL.createObjectURL(new Blob([JSON.stringify({ halcyonTheme: 1, name, theme })], { type: 'application/json' })) });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};
$('timport').onclick = () => $('tfile').click();
$('tfile').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    if (f.size > 3e6) throw 0;
    const d = JSON.parse(await f.text());
    if (d.halcyonTheme !== 1) throw 0;
    theme = clean(d.theme); applyTheme();
    custom[String(d.name).slice(0, 40)] = { ...theme };
    localStorage.custom = JSON.stringify(custom); themeUI();
  } catch { alert('Не удалось импортировать тему'); }
};
