// Впишите адреса своих страниц между кавычками
const LINKS = { 'Reddit': '', 'Discord': '', 'Telegram': '', 'GitHub Discussions': '' };
$('social').replaceChildren(...Object.entries(LINKS).map(([name, url]) =>
  el('button', { className: 'topic', textContent: url ? name : `${name} (скоро)`, disabled: !url,
    onclick: () => { $('settings').close(); addTab(url); } })));
