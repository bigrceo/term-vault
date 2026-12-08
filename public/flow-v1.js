// Hero background: grain flowing through a neck. Generated live, never repeats.
(()=>{const c=document.getElementById('flow');if(!c)return;const x=c.getContext('2d');let W,H,D,P=[];
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
// half-width of the stream at height t (0 top, 1 bottom): wide, pinched in the middle, wide again
const w=t=>{const k=Math.abs(t-.5)*2;return .012+.3*Math.pow(k,1.9)};
const mk=(any)=>({s:(Math.random()*2-1)*Math.pow(Math.random(),.55)*(Math.random()<.5?1:-1),t:any?Math.random():-Math.random()*.08,v:.0016+Math.random()*.0016,a:.25+Math.random()*.75,r:Math.random()<.08?1.7:1});
function size(){D=Math.min(devicePixelRatio||1,2);const r=c.getBoundingClientRect();W=r.width;H=r.height;c.width=W*D;c.height=H*D;x.setTransform(D,0,0,D,0,0);const n=Math.round(Math.min(2600,W*H/520));P=Array.from({length:n},()=>mk(true));x.fillStyle='#070604';x.fillRect(0,0,W,H)}
function frame(){x.fillStyle='rgba(7,6,4,.2)';x.fillRect(0,0,W,H);const cx=W>900?W*.74:W*.5,sc=Math.min(W,1500);
// fine measuring lines, like a gauge
x.strokeStyle='rgba(255,226,170,.05)';x.lineWidth=1;for(let i=1;i<10;i++){const y=Math.round(H*i/10)+.5;x.beginPath();x.moveTo(cx-sc*.34,y);x.lineTo(cx+sc*.34,y);x.stroke()}
for(const p of P){const half=w(Math.min(1,Math.max(0,p.t)))*sc;p.t+=p.v*(.55+.5/(.2+w(Math.min(1,Math.max(0,p.t)))*3));if(p.t>1.04){Object.assign(p,mk(false));continue}
if(p.t<0)continue;const px=cx+p.s*half,py=p.t*H,near=1-Math.min(1,Math.abs(p.t-.5)*2.4);
x.fillStyle='rgba('+(242+near*13|0)+','+(181+near*45|0)+','+(68+near*98|0)+','+(p.a*(.35+near*.65))+')';x.fillRect(px,py,p.r,p.r+near*2.2)}
if(!still)requestAnimationFrame(frame)}
addEventListener('resize',size);size();frame();if(still)for(let i=0;i<90;i++)frame()})();
