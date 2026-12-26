const { ipcRenderer } = require('electron');
const fields = root => {
  const pass = root.querySelector('input[type=password]');
  if (!pass) return {};
  const all = [...(pass.form || document).querySelectorAll('input')];
  const user = all.slice(0, all.indexOf(pass)).reverse().find(i => ['text', 'email', 'tel'].includes(i.type));
  return { user, pass };
};
const offer = () => {
  const { user, pass } = fields(document);
  if (pass?.value) ipcRenderer.send('creds:offer', { user: user?.value || '', pass: pass.value });
};
addEventListener('submit', offer, true);
addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.type === 'password') offer(); }, true);
addEventListener('DOMContentLoaded', async () => {
  const c = await ipcRenderer.invoke('creds:get');
  if (!c) return;
  const fill = () => {
    const { user, pass } = fields(document);
    if (!pass || pass.value) return;
    for (const [el, v] of [[user, c.user], [pass, c.pass]]) if (el) {
      el.value = v; el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  };
  fill(); setTimeout(fill, 1500);
});
// Окно видео закрыто или нажата кнопка возврата
addEventListener('leavepictureinpicture', () => ipcRenderer.sendToHost('pip-end'), true);
