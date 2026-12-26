// Раздел паролей в настройках
const master = () => $('master').value;
async function pwPage() {
  const s = await api.invoke('pw:state');
  $('lock').hidden = s.open; $('vault').hidden = !s.open;
  $('lockmsg').textContent = s.set ? 'Введите пароль доступа' : 'Придумайте пароль доступа (от 6 символов). Восстановить его нельзя.';
  if (!s.open) return $('pwlist').replaceChildren();
  const list = await api.invoke('pw:list') || [];
  $('pwlist').replaceChildren(...list.map(({ origin, user }) => {
    const out = el('code', { textContent: '••••••' }), ask = el('input', { type: 'password', placeholder: 'Пароль доступа', hidden: true });
    ask.onkeydown = async e => {
      if (e.key !== 'Enter') return;
      const p = await api.invoke('pw:show', origin, user, ask.value);
      ask.value = '';
      if (p === null) return ask.placeholder = 'Неверный пароль';
      out.textContent = p; ask.hidden = true; setTimeout(() => out.textContent = '••••••', 30000);
    };
    return el('div', { className: 'row' }, el('span', { textContent: `${origin} · ${user}` }), out, ask,
      el('button', { textContent: 'Показать', onclick: () => { ask.hidden = false; ask.focus(); } }),
      el('button', { textContent: 'Удалить', onclick: async () => { if (confirm('Удалить пароль?')) { await api.invoke('pw:del', origin, user); pwPage(); } } }));
  }));
}
$('lock').onsubmit = async e => {
  e.preventDefault();
  const ok = await api.invoke('pw:unlock', master());
  $('master').value = ''; await pwPage();
  if (!ok) $('lockmsg').textContent = 'Неверный или слишком короткий пароль';
};
$('pwexport').onclick = async () => {
  if (!$('expass').value) return $('expass').focus();
  $('pwmsg').textContent = await api.invoke('pw:export', $('expass').value) ?? ''; $('expass').value = '';
};
$('pwimport').onclick = async () => { $('pwmsg').textContent = await api.invoke('pw:import') ?? ''; pwPage(); };
setInterval(async () => { if (!$('vault').hidden && !(await api.invoke('pw:state')).open) pwPage(); }, 10000);
document.querySelector('[data-page=passwords]').addEventListener('click', pwPage);
$('pwBtn').onclick = () => { $('setBtn').click(); page('passwords'); pwPage(); };
