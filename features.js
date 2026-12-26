// Настройки, темы, сообщество
const KEYS = { bg: 'Фон', panel: 'Панель', text: 'Текст', accent: 'Акцент', g1: 'Градиент: начало', g2: 'Градиент: конец' };
const base = (bg, panel, text, accent, g1 = bg, g2 = panel) => ({ bg, panel, text, accent, g1, g2, img: '', alpha: 0.8, angle: 160 });
const PRESETS = { 'Туман': base('#e8eeec', '#d5e0de', '#173038', '#0f7c8c'), 'Глубина': base('#173038', '#0f2229', '#dcebe8', '#4fc1c9'),
  'Новогодняя': { ...base('#14213d', '#1d2b4f', '#f4f7ff', '#f5c542', '#0b1430', '#4a1f35'), snow: true },
  'Закат': base('#3a2b45', '#2b1f34', '#f1e6f5', '#f0a35e', '#5b2a6e', '#c4603f') };
// Чужим темам не доверяем: только hex-цвета и картинки в data:
const clean = t => {
  const out = { ...PRESETS['Туман'] };
  for (const k in KEYS) if (/^#[0-9a-f]{6}$/i.test(t?.[k])) out[k] = t[k];
  out.img = /^data:image\/(png|jpeg|webp);base64,[a-z0-9+\/=]+$/i.test(t?.img) ? t.img : '';
  out.snow = t?.snow === true;
  if (t?.alpha >= 0.2 && t.alpha <= 1) out.alpha = +t.alpha;
  if (t?.angle >= 0 && t.angle <= 360) out.angle = +t.angle;
  return out;
};
let theme = clean(read('theme')), custom = read('custom', {});
function applyTheme() {
  for (const k in KEYS) document.documentElement.style.setProperty('--' + k, theme[k]);
  document.body.style.backgroundImage = theme.img ? `url("${theme.img}")` : `linear-gradient(${theme.angle}deg,${theme.g1},${theme.g2})`;
  document.documentElement.style.setProperty('--alpha', theme.alpha * 100 + '%');
  localStorage.theme = JSON.stringify(theme);
}
const card = (name, t) => {
  const b = el('button', { className: 'card', textContent: name, onclick: () => { theme = clean(t); applyTheme(); themeUI(); } });
  const c = clean(t);
  b.style.background = c.img ? `center/cover url("${c.img}")` : `linear-gradient(${c.angle}deg,${c.g1},${c.g2})`;
  b.style.color = c.text;
  return b;
};
function themeUI() {
  $('presets').replaceChildren(...Object.entries({ ...PRESETS, ...custom }).map(([n, t]) => card(n, t)));
  $('colors').replaceChildren(...Object.entries(KEYS).map(([k, label]) => el('label', { className: 'row' }, el('span', { textContent: label }),
    el('input', { type: 'color', value: theme[k], oninput: e => { theme[k] = e.target.value; applyTheme(); } }))),
    ...[['alpha', 'Прозрачность панелей', 0.2, 1, 0.05], ['angle', 'Угол градиента', 0, 360, 5]].map(([k, label, min, max, step]) => {
      // Ползунок прозрачности: чем правее, тем прозрачнее
      const flip = v => k === 'alpha' ? +(1.2 - v).toFixed(2) : +v;
      return el('label', { className: 'row' }, el('span', { textContent: label }),
        el('input', { type: 'range', min, max, step, value: flip(theme[k]), oninput: e => { theme[k] = flip(e.target.value); applyTheme(); } }));
    }));
}
// Картинку уменьшаем, чтобы тема не тормозила и влезала на сервер
$('timg').onchange = async e => {
  if (!e.target.files[0]) return;
  const bmp = await createImageBitmap(e.target.files[0]), k = Math.min(1, 1600 / bmp.width);
  const c = el('canvas', { width: bmp.width * k, height: bmp.height * k });
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  theme.img = c.toDataURL('image/jpeg', 0.75); applyTheme(); e.target.value = '';
};
$('noimg').onclick = () => { theme.img = ''; applyTheme(); };
$('tsave').onclick = () => {
  const n = $('tname').value.trim();
  if (!n) return $('tname').focus();
  custom[n] = { ...theme };
  try { localStorage.custom = JSON.stringify(custom); themeUI(); }
  catch { delete custom[n]; alert('Не хватает места: уберите картинку или старые темы'); }
};

async function general() {
  const cfg = await api.invoke('cfg:get');
  $('adblock').checked = cfg.adblock;
  $('exts').replaceChildren(...cfg.ext.map(d => el('div', { className: 'row' }, el('span', { textContent: d }),
    el('button', { textContent: 'Убрать (после перезапуска)', onclick: async () => { await api.invoke('ext:del', d); general(); } }))));
}
$('engine').replaceChildren(...Object.keys(ENGINES).map(n => el('option', { textContent: n })));
$('engine').value = engine();
$('engine').onchange = e => localStorage.engine = e.target.value;
$('adblock').onchange = e => api.invoke('cfg:adblock', e.target.checked);
$('extadd').onclick = async () => { $('extmsg').textContent = await api.invoke('ext:add'); general(); };

function page(id) {
  document.querySelectorAll('section').forEach(s => s.hidden = s.id !== id);
}
document.querySelectorAll('[data-page]').forEach(b => b.onclick = () => page(b.dataset.page));
$('setBtn').onclick = () => { general(); themeUI(); page('general'); $('settings').showModal(); };
applyTheme();
