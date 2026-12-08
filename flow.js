// Hero: a slowly turning hourglass made of light. Grains fall through the neck and pile up at the bottom;
// the top empties, then the glass flips and it starts again. Pointer tilts it. Drawn live, never repeats.
(()=>{const c=document.getElementById('flow');if(!c)return;const x=c.getContext('2d');
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;let W,H,D,cx,cy,S,shell=[],sand=[],t0=performance.now(),mx=0,my=0,tx=0,ty=0;
const R=(a,b)=>a+Math.random()*(b-a);
// hourglass radius at height y in [-1,1]: wide at the caps, pinched at the neck
const rad=y=>.06+.62*Math.pow(Math.abs(y),1.35);
function build(){shell=[];for(let i=0;i<1400;i++){const y=R(-1,1),a=R(0,Math.PI*2);shell.push({y,a,r:rad(y)*(1+R(-.012,.012)),b:R(.25,1)})}
for(let k=0;k<2;k++)for(let i=0;i<110;i++)shell.push({y:k?1:-1,a:R(0,Math.PI*2),r:R(0,.7),b:R(.5,1),cap:1});
sand=[];for(let i=0;i<1400;i++)sand.push(grain(true))}
function grain(init){const top=1-.86*Math.cbrt(Math.random());const a=R(0,Math.PI*2),rr=Math.sqrt(Math.random())*rad(-top)*.92;return{a,rr,y:-top,v:0,state:'top',b:R(.5,1)}}
function size(){D=Math.min(devicePixelRatio||1,2);const r=c.getBoundingClientRect();W=r.width;H=r.height;c.width=W*D;c.height=H*D;x.setTransform(D,0,0,D,0,0);cx=W>900?W*.74:W*.5;cy=H*.5;S=Math.min(H*.36,W>900?W*.19:W*.4)}
let pile=0,flip=0,flipping=0;
function proj(px,py,pz,rot){const ca=Math.cos(rot),sa=Math.sin(rot);let X=px*ca-pz*sa,Z=px*sa+pz*ca;const ct=Math.cos(ty),st=Math.sin(ty);let Y=py*ct-Z*st;Z=py*st+Z*ct;const f=2.6/(2.6+Z);return[cx+X*S*f,cy+Y*S*f,f,Z]}
function frame(now){const t=(now-t0)/1000;tx+=(mx-tx)*.04;ty+=(my*.25-ty)*.04;const rot=t*.22+tx*.6;
x.fillStyle='rgba(7,6,4,.32)';x.fillRect(0,0,W,H);
// soft amber bloom behind the neck
const g=x.createRadialGradient(cx,cy,0,cx,cy,S*1.1);g.addColorStop(0,'rgba(242,181,68,.10)');g.addColorStop(1,'rgba(242,181,68,0)');x.fillStyle=g;x.fillRect(cx-S*1.2,cy-S*1.2,S*2.4,S*2.4);
const sgn=flip?-1:1;
// glass
for(const p of shell){const yy=p.y*sgn;const[X,Y,f,Z]=proj(Math.cos(p.a)*p.r,yy,Math.sin(p.a)*p.r,rot);const l=.25+.75*(1-(Z+1)/2);x.fillStyle=`rgba(255,${200+(l*40|0)},${120+(l*80|0)},${p.b*l*.55})`;x.fillRect(X,Y,1.1*f,1.1*f)}
// sand
let left=0,rel=0;const N=sand.length;for(const s of sand){if(s.state==='top'){left++;if(rel<2&&Math.random()<.004){rel++;s.state='fall';s.v=.004;s.y=-.04;s.rr=R(0,.02)}}
else if(s.state==='fall'){s.v+=.0012;s.y+=s.v;const lvl=.98-.78*Math.cbrt(pile/N);if(s.y>=lvl){s.state='pile';const h=R(0,1);s.y=.98-(.98-lvl)*Math.pow(h,1.6);s.rr=Math.sqrt(Math.random())*rad(s.y)*.9*(1-.55*(1-Math.pow(h,1.6))*0);s.rr=Math.min(s.rr,rad(s.y)*.9*(1-Math.pow(1-h,3)*.6));pile++}}
const yy=s.y*sgn;const[X,Y,f]=proj(Math.cos(s.a)*s.rr,yy,Math.sin(s.a)*s.rr,rot);const hot=s.state==='fall'?1:.55;
x.fillStyle=`rgba(255,${210+hot*35|0},${140+hot*80|0},${s.b*(.45+hot*.5)})`;x.fillRect(X,Y,1.6*f,(s.state==='fall'?4:1.6)*f)}
// the bright thread through the neck
const[nx,ny]=proj(0,0,0,rot);const tg=x.createLinearGradient(nx,ny-S*.25,nx,ny+S*.6);tg.addColorStop(0,'rgba(255,235,190,0)');tg.addColorStop(.35,'rgba(255,235,190,.85)');tg.addColorStop(1,'rgba(255,235,190,0)');x.fillStyle=tg;x.fillRect(nx-.8,ny-S*.25,1.6,S*.85);
x.fillStyle='rgba(255,240,205,.9)';x.beginPath();x.arc(nx,ny,2.2,0,7);x.fill();
if(left<12&&!flipping){flipping=1;setTimeout(()=>{flip^=1;pile=0;for(const s of sand){s.y=-s.y;s.state='top';s.rr=Math.sqrt(Math.random())*rad(s.y)*.92;s.v=0;if(s.y>-.12)s.y=-R(.12,.98)}flipping=0},1400)}
if(!still)requestAnimationFrame(frame)}
addEventListener('pointermove',e=>{mx=(e.clientX/innerWidth-.5)*2;my=(e.clientY/innerHeight-.5)*2},{passive:true});
addEventListener('resize',size);size();build();x.fillStyle='#070604';x.fillRect(0,0,W,H);if(still){for(let i=0;i<120;i++)frame(t0+i*16)}else requestAnimationFrame(frame)})();
