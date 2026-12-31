import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {createBadge} from './model.js';

export function start(box){
  const canvas=box.querySelector('canvas');
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-3.32,3.32,3.32,-3.32,.1,25);
  camera.position.z=10;
  const pmrem=new T.PMREMGenerator(renderer);
  const room=new RoomEnvironment();
  const environment=pmrem.fromScene(room,.04);
  scene.environment=environment.texture;
  scene.environmentIntensity=.85;
  room.dispose();
  pmrem.dispose();
  const {root,pose}=createBadge();
  scene.add(root,new T.HemisphereLight(0xe1edff,0x888795,0.75));
  for (const [x,y,z,color,power] of [[-4,6,4,0xffffff,2.6],[4,1,4,0xc5ddff,1.4],[0,-4,2,0xffb18b,.8]]){
    const light=new T.DirectionalLight(color,power);
    light.position.set(x,y,z);
    scene.add(light);
  }
  let yaw=-18;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let running=!reduced.matches;
  let visible=true, frame, last=0, angle=0;
  function paint(){
    pose(angle);
    root.rotation.y=yaw*Math.PI/180;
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
  reduced.addEventListener('change',()=>{running=!reduced.matches;sync();paint()});
  canvas.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();yaw=Math.max(-45,Math.min(45,yaw+(e.key==='ArrowLeft'?-8:8)));paint()}};
  let drag=null;
  canvas.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0) return;
    drag={id:e.pointerId,x:e.clientX,yaw};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!drag || drag.id!==e.pointerId || !canvas.hasPointerCapture(e.pointerId)) return;
    yaw=Math.max(-45,Math.min(45,drag.yaw+(e.clientX-drag.x)*100/Math.max(1,canvas.clientWidth)));
    paint();
  };
  const endDrag=e=>{if(drag?.id===e.pointerId) drag=null;};
  canvas.onpointerup=endDrag;
  canvas.onpointercancel=endDrag;
  canvas.onlostpointercapture=endDrag;
  canvas.onwebglcontextlost=e=>{e.preventDefault();visible=false;sync();box.classList.remove('live')};
  canvas.onwebglcontextrestored=()=>{box.classList.add('live');visible=true;sync();paint()};
  box.classList.add('live');
  sync();
}
