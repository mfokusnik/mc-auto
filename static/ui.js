document.querySelectorAll('.compare input').forEach(slider => {
  slider.oninput = () => {
    slider.previousElementSibling.style.clipPath = 'inset(0 '+(100-slider.value)+'% 0 0)';
  };
});
document.querySelectorAll('[value=delete]').forEach(button => {
  button.onclick = () => confirm('Удалить запись с сайта?');
});
const find = document.querySelector('.find');
if (find) {
  find.hidden = false;
  const input = find.querySelector('input');
  const lower = text => text.toLowerCase().replaceAll('ё', 'е');
  const services = [...document.querySelectorAll('#services .service')].map(row => [
    row, lower(row.querySelector('span').textContent + ' ' + (row.querySelector('p')?.textContent || ''))
  ]);
  input.oninput = () => {
    const words = lower(input.value.trim()).split(/\s+/);
    for (const [row, text] of services) row.hidden = !words.every(word => text.includes(word));
    document.querySelector('#services-empty').hidden = services.some(([row]) => !row.hidden);
  };
}
const dock = document.querySelector('.dock');
if (dock && 'IntersectionObserver' in window) {
  const hero = document.querySelector('.hero');
  new IntersectionObserver(([entry]) => {
    dock.hidden = entry.isIntersecting;
  }).observe(hero);
}

document.querySelectorAll('.launch').forEach(button => {
  button.onclick = async () => {
    button.disabled = true;
    button.textContent = 'Загружаем модель…';
    try {
      const viewer = await import('/static/viewer.js');
      viewer.start(button.closest('.exhibit'));
    } catch {
      button.textContent = '3D недоступно в этом браузере';
    }
  };
});

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.animate([{opacity:.25,transform:'translateY(18px)'},{opacity:1,transform:'none'}],
                     {duration:440,easing:'ease-out'});
      observer.unobserve(target);
    }
  });
  document.querySelectorAll('main section').forEach(el=>observer.observe(el));
}
