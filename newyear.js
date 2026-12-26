// Таймер до Нового года, ёлка и снег
const box = $('ny'), cv = $('snow'), ctx = cv.getContext('2d');
// Время берётся по часовому поясу компьютера
function tick() {
  const now = new Date();
  if (now.getMonth() === 0 && now.getDate() === 1) return $('left').textContent = 'С Новым годом! 🎉';
  const s = Math.floor((new Date(now.getFullYear() + 1, 0, 1) - now) / 1000);
  const two = n => String(n).padStart(2, '0');
  $('left').textContent = `${Math.floor(s / 86400)} ${T('д')} ${two(Math.floor(s / 3600) % 24)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}
tick(); setInterval(tick, 1000);

// Снег: 60 точек, 30 кадров в секунду, пауза при свёрнутом окне
new ResizeObserver(() => { cv.width = box.clientWidth; cv.height = box.clientHeight; }).observe(box);
const flakes = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), r: 0.7 + Math.random() * 1.8, p: Math.random() * 6 }));
setInterval(() => {
  if (document.hidden || !cv.height) return;
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = '#ffffffcc'; ctx.beginPath();
  for (const f of flakes) {
    f.y = (f.y + f.r * 0.0018) % 1; f.p += 0.03;
    const x = f.x * cv.width + Math.sin(f.p) * 8, y = f.y * cv.height;
    ctx.moveTo(x + f.r, y); ctx.arc(x, y, f.r, 0, 7);
  }
  ctx.fill();
}, 33);

// Редкий медленный снег по всему окну в новогодней теме
const sky = $('sky'), sc = sky.getContext('2d');
const fit = () => { sky.width = innerWidth; sky.height = innerHeight; };
addEventListener('resize', fit); fit();
$('snowon').checked = localStorage.snow !== 'off';
$('snowon').onchange = e => localStorage.snow = e.target.checked ? 'on' : 'off';
const slow = Array.from({ length: 22 }, () => ({ x: Math.random(), y: Math.random(), r: 1.5 + Math.random() * 2, p: Math.random() * 6 }));
let drawn = false;
setInterval(() => {
  const on = theme.snow && $('snowon').checked && !document.hidden;
  if (!on && !drawn) return;
  sc.clearRect(0, 0, sky.width, sky.height); drawn = on;
  if (!on) return;
  sc.fillStyle = '#ffffffd0'; sc.strokeStyle = '#7f9bc4'; sc.lineWidth = 0.6;
  for (const f of slow) {
    f.y = (f.y + f.r * 0.00035) % 1; f.p += 0.015;
    sc.beginPath(); sc.arc(f.x * sky.width + Math.sin(f.p) * 14, f.y * sky.height, f.r, 0, 7); sc.fill(); sc.stroke();
  }
}, 50);
