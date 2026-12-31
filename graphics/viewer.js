import * as T from 'three';
import {createBadge} from './model.js';

export function start(box){
  const canvas=box.querySelector('canvas');
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-3.32,3.32,3.32,-3.32,.1,25);
  camera.position.z=10;
  const {root,pose}=createBadge();
  scene.add(root,new T.HemisphereLight(0xe1edff,0x888795,2.15));
  for (const [x,y,z,color,power] of [[-4,6,4,0xffffff,3],[4,1,4,0xa6cbff,2.4],[0,-4,2,0xff9052,1.7]]){
    const light=new T.DirectionalLight(color,power);
    light.position.set(x,y,z);
    scene.add(light);
  }
  const range=box.querySelector('input'), play=box.querySelector('.play');
  let running=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible=true, frame, last=0, angle=0;
  function paint(){
    pose(angle);
    root.rotation.y=Number(range.value)*Math.PI/180;
    root.rotation.x=-.12;
    renderer.render(scene,camera);
  }
  function tick(now){
    if(last && now-last<30){frame=requestAnimationFrame(tick);return;}
    if(last) angle+=Math.min(120,now-last)*Math.PI/3000;
    last=now;
    paint();
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);
    last=0;
    play.textContent=running?'Пауза':'Запустить';
    if(running && visible && !document.hidden) frame=requestAnimationFrame(tick);
  }
  function resize(){
    const w=box.querySelector('.model').clientWidth;
    renderer.setSize(w,w,false);
    paint();
  }
  resize();
  new ResizeObserver(resize).observe(box.querySelector('.model'));
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas);
  document.addEventListener('visibilitychange',sync);
  play.onclick=()=>{running=!running;sync()};
  range.oninput=paint;
  let origin;
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    origin=e.clientX-Number(range.value)*canvas.clientWidth/160;
  };
  canvas.onpointermove=e=>{
    if(canvas.hasPointerCapture(e.pointerId)){
      range.value=(e.clientX-origin)*160/canvas.clientWidth;
      paint();
    }
  };
  canvas.onwebglcontextlost=e=>{e.preventDefault();visible=false;sync();box.classList.remove('live')};
  canvas.onwebglcontextrestored=()=>{box.classList.add('live');visible=true;sync();paint()};
  box.classList.add('live');
  sync();
}
