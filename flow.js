// Hero background: the banner's hourglass of light, alive. Thousands of amber grains stream down a
// funnel, stretch and brighten as they squeeze through the neck, then fan out again. Fades into the page.
(()=>{const c=document.getElementById('flow');if(!c)return;const x=c.getContext('2d');
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;let W,H,D,cx,K,P=[],mx=0,tx=0;
const w=t=>{const k=Math.abs(t-.5)*2;return .012+.3*Math.pow(k,1.9)};
const R=Math.random,mk=init=>{const sg=R()<.5?1:-1;return{s:sg*R()*Math.pow(R(),.55),t:init?R():-R()*.1,v:.0009+R()*.0009,a:.25+R()*.75,f:R()<.08?2.2:1.2}};
function size(){D=Math.min(devicePixelRatio||1,2);const r=c.getBoundingClientRect();W=r.width;H=r.height;c.width=W*D;c.height=H*D;x.setTransform(D,0,0,D,0,0);cx=W>900?W*.72:W*.5;K=W>900?Math.min(W*.78,H*2.3):W*1.5;const n=Math.round(Math.min(7000,W*H/170));P=Array.from({length:n},()=>mk(true));x.fillStyle='#070604';x.fillRect(0,0,W,H)}
function frame(){tx+=(mx-tx)*.03;x.fillStyle='rgba(7,6,4,.38)';x.fillRect(0,0,W,H);const ox=cx+tx*18;
const g=x.createRadialGradient(ox,H*.5,0,ox,H*.5,H*.55);g.addColorStop(0,'rgba(242,181,68,.13)');g.addColorStop(1,'rgba(242,181,68,0)');x.fillStyle=g;x.fillRect(0,0,W,H);
x.strokeStyle='rgba(255,226,170,.05)';x.lineWidth=1;for(let i=1;i<10;i++){const y=Math.round(H*i/10)+.5;x.beginPath();x.moveTo(ox-K*.24,y);x.lineTo(ox+K*.24,y);x.stroke()}
for(const p of P){const tt=Math.min(1,Math.max(0,p.t)),ww=w(tt);p.t+=p.v*(.6+.45/(.15+ww*3.2));if(p.t>1.03){Object.assign(p,mk(false));continue}if(p.t<0)continue;
const near=1-Math.min(1,Math.abs(tt-.5)*2.4),px=ox+p.s*ww*K,py=tt*H;
x.fillStyle=`rgba(${242+near*13|0},${181+near*45|0},${68+near*98|0},${p.a*(.35+near*.65)})`;x.fillRect(px,py,p.f,p.f+near*9+1.5)}
const nx=ox,ny=H*.5,tg=x.createLinearGradient(0,ny-H*.12,0,ny+H*.16);tg.addColorStop(0,'rgba(255,240,205,0)');tg.addColorStop(.45,'rgba(255,240,205,.55)');tg.addColorStop(1,'rgba(255,240,205,0)');x.fillStyle=tg;x.fillRect(nx-1,ny-H*.12,2,H*.28);
if(!still)requestAnimationFrame(frame)}
addEventListener('pointermove',e=>{mx=(e.clientX/innerWidth-.5)*2},{passive:true});
addEventListener('resize',size);size();if(still){for(let i=0;i<200;i++)frame()}else requestAnimationFrame(frame)})();
