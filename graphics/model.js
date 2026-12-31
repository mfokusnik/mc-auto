import * as T from 'three';

const tau = Math.PI * 2;
const metal = (color, metalness=.68, roughness=.34) =>
  new T.MeshStandardMaterial({color, metalness, roughness});

export function createBadge() {
  const root = new T.Group();
  root.name = 'MC-AUTO';
  const steel=metal(0xc7d2df), graphite=metal(0x333c49), rim=metal(0x657588);
  const black=metal(0x111620,.32), red=metal(0xff4916,.22), blue=metal(0x1c78ff,.24);
  function add(parent,geo,mat,x=0,y=0,z=0) {
    const obj=new T.Mesh(geo,mat);
    obj.position.set(x,y,z);
    parent.add(obj);
    return obj;
  }
  function disk(parent,r,d,mat,x,y,z,n=72) {
    const obj=add(parent,new T.CylinderGeometry(r,r,d,n),mat,x,y,z);
    obj.rotation.x=Math.PI/2;
    return obj;
  }
  function ring(parent,r,t,mat,z) {
    return add(parent,new T.TorusGeometry(r,t,8,96),mat,0,0,z);
  }
  function cut(parent,shape,mat,z,depth=.09) {
    return add(parent,new T.ExtrudeGeometry(shape,{depth,bevelThickness:.014,
      bevelSize:.013,bevelSegments:2,curveSegments:24}),mat,0,0,z);
  }
  const gear = new T.Shape();
  for(let i=0;i<16;i++){
    for(const [offset,r] of [[-.5,1.89],[-.34,1.9],[-.26,2.04],[.26,2.04],[.34,1.9]]){
      const a=tau*(i+offset)/16;
      gear[i===0 && offset===-.5?'moveTo':'lineTo'](Math.cos(a)*r,Math.sin(a)*r);
    }
  }
  gear.closePath();
  const bore=new T.Path();
  bore.absarc(0,0,1.68,0,tau,true);
  gear.holes.push(bore);
  const wheel=cut(root,gear,rim,-.19,.3);
  wheel.name='Gear';
  disk(root,1.74,.21,black,0,0,0);
  ring(root,1.64,.042,steel,.12);
  ring(root,1.55,.021,graphite,.14);
  for(let i=0;i<16;i++){
    const a=tau*i/16;
    disk(wheel,.063,.038,steel,1.8*Math.cos(a),1.8*Math.sin(a),.31,6);
  }
  const key=new T.Group();
  root.add(key);
  key.rotation.z=-.86;
  add(key,new T.BoxGeometry(.19,2.36,.085),rim,0,0,.19);
  ring(key,.19,.061,steel,.19).position.y=-1.22;
  add(key,new T.TorusGeometry(.21,.065,8,32,Math.PI*1.49),steel,0,1.22,.19).rotation.z=2.38;
  const m=new T.Shape();
  m.moveTo(-.75,-1.14);m.bezierCurveTo(-1.38,-.6,-1.39,.38,-1.02,1);
  m.lineTo(-.63,.33);m.lineTo(-.25,1.33);m.lineTo(-.1,1.33);
  m.lineTo(-.1,-1.33);m.lineTo(-.29,-1.33);m.lineTo(-.29,.72);
  m.lineTo(-.61,-.11);m.lineTo(-1,.57);
  m.bezierCurveTo(-1.18,-.1,-1.02,-.63,-.61,-1);m.closePath();
  cut(root,m,red,.28,.16);
  const c=new T.Shape();
  c.moveTo(1.2,.62);c.quadraticCurveTo(.9,1.22,.1,1.35);
  c.lineTo(.1,-1.35);c.quadraticCurveTo(.93,-1.2,1.24,-.52);
  c.lineTo(1.07,-.44);c.quadraticCurveTo(.77,-.97,.29,-1.09);
  c.lineTo(.29,1.09);c.quadraticCurveTo(.8,.97,1.04,.53);c.closePath();
  cut(root,c,blue,.28,.16);

  // Each piston slides along its local Y axis. The pin follows a circular crank.
  const rods=[];
  for(let i=0;i<4;i++){
    const axis=new T.Group();
    root.add(axis);axis.rotation.z=tau*(i+.5)/4;
    const crank=disk(axis,.243,.071,graphite,0,1.88,.19,36);
    const rod=new T.Group(), piston=new T.Group();
    axis.add(rod,piston);
    rod.name='Rod'+i;piston.name='Piston'+i;
    const length=.74;
    add(rod,new T.BoxGeometry(.125,length,.077),steel,0,length/2,0);
    add(rod,new T.BoxGeometry(.052,.44,.012),graphite,0,length/2,.043);
    disk(rod,.136,.12,steel,0,0,0,32);
    disk(rod,.08,.14,black,0,0,0,16);
    disk(rod,.05,.16,rim,0,0,0,6);
    const barrel=add(piston,new T.CylinderGeometry(.295,.295,.42,40),steel);
    for(const y of [.06,.115,.17]){
      add(barrel,new T.CylinderGeometry(.298,.298,.022,40),black,0,y,0);
    }
    disk(piston,.069,.018,graphite,0,-.057,.294,24);
    rods.push(angle=>{
      const a=angle+i*Math.PI, x=.126*Math.sin(a), y=crank.position.y+.126*Math.cos(a);
      rod.position.set(x,y,.31);
      rod.rotation.z=Math.asin(x/length);
      piston.position.set(0,y+Math.sqrt(length**2-x**2),.31);
    });
  }
  function pose(angle){
    wheel.rotation.z=angle;
    rods.forEach(update=>update(angle));
  }
  pose(0);
  return {root,pose};
}
