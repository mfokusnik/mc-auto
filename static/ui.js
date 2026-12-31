document.querySelectorAll('.compare input').forEach(slider => {
  slider.oninput = () => {
    slider.previousElementSibling.style.clipPath = 'inset(0 '+(100-slider.value)+'% 0 0)';
  };
});
document.querySelectorAll('[value=delete]').forEach(button => {
  button.onclick = () => confirm('Удалить запись с сайта?');
});
const badge = document.querySelector('.badge');
if (badge && matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
  badge.onpointermove = e => {
    const x = e.offsetX / badge.width - .5, y = e.offsetY / badge.height - .5;
    badge.style.transform = 'perspective(850px) rotateY('+x*18+'deg) rotateX('+(-y*18)+'deg)';
  };
  badge.onpointerleave = () => badge.style.transform = '';
}
