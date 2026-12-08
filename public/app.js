(()=>{const B=window.BRAND,NIL=document.createElement('div'),$=id=>document.getElementById(id)||NIL;
const pad=h=>h.replace(/^0x/,'').padStart(64,'0'),U=n=>pad(BigInt(n).toString(16));
const fmt=(v,d=2)=>(Number(v)/1e6).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const short=v=>{const n=Number(v)/1e6;return n>=1e6?(n/1e6).toFixed(2)+'M':n>=1e3?(n/1e3).toFixed(1)+'K':n.toFixed(0)};
async function rpc(method,params,tries=4){for(let i=0;i<tries;i++){try{const r=await fetch(B.rpc,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});const j=await r.json();if(j.result!==undefined)return j.result;throw new Error(j.error?.message||'rpc')}catch(e){if(i===tries-1)throw e;await new Promise(s=>setTimeout(s,500*(i+1)))}}}
const call=(to,data)=>rpc('eth_call',[{to,data},'latest']);
const words=h=>{h=h.slice(2);const o=[];for(let i=0;i<h.length;i+=64)o.push(BigInt('0x'+h.slice(i,i+64)));return o};
let terms=[{duration:604800,apr:800,cap:0n,open:0n,room:null},{duration:2592000,apr:1200,cap:0n,open:0n,room:null}],sel=1,acct=null,live=false;
const quote=(t,a)=>a*BigInt(t.apr)*BigInt(t.duration)/(10000n*31536000n);
const amount=()=>{const v=parseFloat(($('amt').value||'1000').replace(/,/g,''));return isFinite(v)&&v>0?BigInt(Math.round(v*1e6)):0n};
function draw(){const t=terms[sel],a=amount(),i=quote(t,a);
document.querySelectorAll('[data-term]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.term==sel));
for(const k of[0,1]){const s=(terms[k].apr/100).toFixed(terms[k].apr%100?2:0)+'%';$('t-apr'+k).textContent=s;if(live)$('f-apr'+k).textContent=s+' APR'}
$('q-dep').textContent=fmt(a)+' USDC';$('q-int').textContent='+'+fmt(i,4)+' USDC';$('q-tot').textContent=fmt(a+i,4)+' USDC';
$('q-date').textContent=new Date(Date.now()+t.duration*1e3).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
$('q-bar').style.width=a>0n?Math.min(100,Number(i*10000n/a)/Math.max(1,Number(quote(terms[1],1000000n))/100)*1)+'%':'0%';
const r=$('q-room');if(t.room!==null){if(t.room===0n){r.textContent='The reserve is empty. It fills from trading fees, and deposits open as soon as it is funded.';r.className='msg'}else if(a>t.room){r.textContent='Room left for this term: '+fmt(t.room,0)+' USDC. Lower the amount.';r.className='msg err'}else{r.textContent='Room left for this term: '+fmt(t.room,0)+' USDC';r.className='msg'}}
const g=$('go');if(!B.vault){g.textContent='Vault opens at launch';g.disabled=true}else if(!acct){g.textContent='Connect wallet';g.disabled=false}else{g.textContent='Deposit '+fmt(a,0)+' USDC for '+(t.duration/86400)+' days';g.disabled=a===0n||(t.room!==null&&a>t.room)}if(B.vault&&t.room===0n){g.textContent='Opens with the first fees';g.disabled=true}}
async function load(){if(!B.vault){for(const id of['f-open','f-paid','p-bal','p-prin','p-int','p-res','p-cov'])$(id).textContent='–';for(const k of[0,1])$('f-apr'+k).textContent=(terms[k].apr/100)+'% APR';$('p-terms').innerHTML=terms.map(t=>`<tr><td>${t.duration/86400} days</td><td>${t.apr/100}%</td><td>–</td><td class="r">–</td></tr>`).join('');$('p-src').textContent='The vault is not deployed yet. Numbers appear here the moment it is.';draw();return}
try{const v=B.vault,[t0,t1,res,lp,li,paid,bal,c0,c1]=await Promise.all([call(v,'0xc0aa0e8a'+U(0)),call(v,'0xc0aa0e8a'+U(1)),call(v,'0xcd3293de'),call(v,'0xbfe50788'),call(v,'0xec57af8e'),call(v,'0x96e4547c'),call(B.usdc,'0x70a08231'+pad(v)),call(v,'0xf086422c'+U(0)),call(v,'0xf086422c'+U(1))]);
[t0,t1].forEach((h,k)=>{const w=words(h);terms[k]={duration:Number(w[0]),apr:Number(w[1]),cap:w[2],open:w[3],room:BigInt(k?c1:c0)}});
const R=BigInt(res),P=BigInt(lp),I=BigInt(li),Bal=BigInt(bal),owed=P+I+R;live=true;
$('f-open').textContent='$'+short(P);$('f-paid').textContent='$'+fmt(BigInt(paid));
$('p-bal').textContent=fmt(Bal)+' USDC';$('p-prin').textContent=fmt(P)+' USDC';$('p-int').textContent=fmt(I)+' USDC';$('p-res').textContent=fmt(R)+' USDC';
$('p-cov').textContent=owed===0n?'Nothing owed yet':(Number(Bal*10000n/owed)/100).toFixed(2)+'%';
$('p-terms').innerHTML=terms.map(t=>`<tr><td>${t.duration/86400} days</td><td>${t.apr/100}%</td><td>${fmt(t.open,0)} USDC</td><td class="r">${fmt(t.room,0)} USDC</td></tr>`).join('');
$('p-src').textContent='Source: '+v+' on Elysium, block read just now.';{const E=document.getElementById('r-empty'),L=document.getElementById('r-ledger');if(E&&L){const empty=Bal===0n&&P===0n;E.hidden=!empty;L.hidden=empty;const sb=document.getElementById('r-sub');if(sb)sb.textContent='Read from '+v.slice(0,6)+'…'+v.slice(-4)+' on Elysium every time this page loads.'}}draw();window.__calc&&window.__calc();if(acct)mine()}catch(e){$('p-src').textContent='Could not reach the Elysium RPC. Retrying.';setTimeout(load,4000)}}
async function mine(){const v=B.vault,w=words(await call(v,'0x7df3a07f'+pad(acct)));const ids=w.slice(2);const sec=$('mine');if(!ids.length){sec.hidden=true;return}
const ps=await Promise.all(ids.map(async id=>{const p=words(await call(v,'0x99fbab88'+U(id)));return{id,principal:p[1],interest:p[2],maturity:Number(p[4]),term:Number(p[5]),closed:p[6]===1n}}));
const now=Date.now()/1e3;sec.hidden=false;
$('rows').innerHTML=ps.reverse().map(p=>`<tr><td>${terms[p.term].duration/86400} days</td><td>${fmt(p.principal)} USDC</td><td>+${fmt(p.interest,4)}</td><td>${new Date(p.maturity*1e3).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</td><td class="r">${p.closed?'<span class="label">Closed</span>':now>=p.maturity?`<button class="btn sm" data-w="${p.id}">Withdraw</button>`:`<button class="btn sm ghost" data-x="${p.id}">Exit early</button>`}</td></tr>`).join('')}
const say=(t,c='')=>{const m=$('msg');m.textContent=t;m.className='msg '+c};
async function wait(h){for(let i=0;i<60;i++){const r=await rpc('eth_getTransactionReceipt',[h]);if(r)return r.status==='0x1';await new Promise(s=>setTimeout(s,1200))}return false}
const send=data=>window.ethereum.request({method:'eth_sendTransaction',params:[{from:acct,...data}]});
async function connect(){if(!window.ethereum){say('No wallet found. Open this page in a wallet browser or install one.','err');return}
const a=await window.ethereum.request({method:'eth_requestAccounts'});acct=a[0];const hex='0x'+B.chainId.toString(16);
try{await window.ethereum.request({method:'wallet_switchEthereumChain',params:[{chainId:hex}]})}catch(e){await window.ethereum.request({method:'wallet_addEthereumChain',params:[{chainId:hex,chainName:'Elysium',nativeCurrency:{name:'HYPE',symbol:'HYPE',decimals:18},rpcUrls:[B.rpc]}]})}
const b=BigInt(await call(B.usdc,'0x70a08231'+pad(acct)));$('bal').textContent='Balance '+fmt(b)+' USDC';draw();mine()}
async function deposit(){const a=amount(),v=B.vault;try{const g=$('go');g.disabled=true;
const al=BigInt(await call(B.usdc,'0xdd62ed3e'+pad(acct)+pad(v)));
if(al<a){say('Step 1 of 2: approve USDC in your wallet.');const h=await send({to:B.usdc,data:'0x095ea7b3'+pad(v)+U(a)});if(!await wait(h))throw new Error('Approval failed')}
say('Confirm the deposit in your wallet.');const h=await send({to:v,data:'0xf4d4c9d7'+U(sel)+U(a)});say('Waiting for the block…');
if(!await wait(h))throw new Error('Deposit reverted');say('Deposit open. Interest is locked.','ok');load()}catch(e){say(e.message?.slice(0,120)||'Cancelled','err')}finally{draw()}}
document.addEventListener('click',async e=>{const t=e.target.closest('[data-term]');if(t){sel=+t.dataset.term;draw();return}
const w=e.target.closest('[data-w],[data-x]');if(w){try{w.disabled=true;const h=await send({to:B.vault,data:(w.dataset.w?'0x2e1a7d4d'+U(w.dataset.w):'0x3c6a4e61'+U(w.dataset.x))});await wait(h);load()}catch(_){w.disabled=false}}});
$('amt').addEventListener('input',draw);$('go').addEventListener('click',()=>acct?deposit():connect());
(()=>{const sel='.reveal',show=()=>{for(const e of document.querySelectorAll(sel+':not(.in)')){const r=e.getBoundingClientRect();if(r.top<innerHeight*.94&&r.bottom>0)e.classList.add('in')}};addEventListener('scroll',show,{passive:true});addEventListener('resize',show);addEventListener('load',show);let n=0;const t=setInterval(()=>{show();if(++n>20)clearInterval(t)},150);show()})();const cal=document.getElementById('calc');if(cal){const u=()=>{const v=+cal.value;for(const k of[0,1]){const t=terms[k],i=v*t.apr/10000*t.duration/31536000;const e=document.getElementById('c'+k);if(e)e.textContent='+'+i.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' USDC'}document.getElementById('calc-v').textContent=v.toLocaleString('en-US')+' USDC';cal.style.setProperty('--f',(v/50000*100)+'%')};cal.addEventListener('input',u);u();window.__calc=u}
const fg=document.getElementById('fund-go');if(fg)fg.addEventListener('click',async()=>{const m=(t,c='')=>{const e=document.getElementById('fund-msg');e.textContent=t;e.className='msg '+c};if(!B.vault){m('The vault is not deployed yet.');return}try{if(!acct){await connect();if(!acct)return}const a=BigInt(Math.round(parseFloat(document.getElementById('fund').value||'0')*1e6));if(a<=0n)throw new Error('Enter an amount');const al=BigInt(await call(B.usdc,'0xdd62ed3e'+pad(acct)+pad(B.vault)));if(al<a){m('Step 1 of 2: approve USDC in your wallet.');if(!await wait(await send({to:B.usdc,data:'0x095ea7b3'+pad(B.vault)+U(a)})))throw new Error('Approval failed')}m('Confirm the funding in your wallet.');if(!await wait(await send({to:B.vault,data:'0xca1d209d'+U(a)})))throw new Error('Funding reverted');m('Reserve funded.','ok');load()}catch(e){m((e.message||'Cancelled').slice(0,120),'err')}});
draw();load();setInterval(()=>B.vault&&load(),30000)})();
