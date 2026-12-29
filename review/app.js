const $=id=>document.getElementById(id), phone=$('phone'), render=$('render'), seek=$('seek');
let state={}, result=null, showing='matched', markers=[], stamp=0;
const time=f=>[Math.floor(f/1800),Math.floor(f/30)%60,f%30].map(x=>String(x).padStart(2,'0')).join(':');
const pct=x=>(100*x).toFixed(1)+'%';
function jump(frame){
  phone.pause();render.pause();
  const f=Math.min(1224,Math.max(0,frame));
  phone.currentTime=render.currentTime=(f+.15)/30;
  update();
}
function update(){
  const f=Math.min(1224,Math.floor(phone.currentTime*30));
  seek.value=f;$('time').textContent=time(f);
  $('play').textContent=phone.paused?'Play':'Pause';
  markers.forEach(([i,btn],j)=>btn.classList.toggle('selected',i<=f&&(!markers[j+1]||markers[j+1][0]>f)));
}
function sync(){
  if(!phone.paused){
    const drift=phone.currentTime-render.currentTime;
    if(Math.abs(drift)>.07&&!render.seeking)render.currentTime=phone.currentTime;
    update();
  }
  requestAnimationFrame(sync);
}
function change(mode){
  showing=mode;phone.pause();render.pause();
  $('before').classList.toggle('active',mode==='render');
  $('after').classList.toggle('active',mode==='matched');
  $('take').textContent=mode==='matched'?'UNREAL · MATCHED':'UNREAL · PREVIOUS';
  render.onloadedmetadata=()=>{render.currentTime=phone.currentTime};
  render.src='/'+mode+'?v='+stamp;
  update();
}
$('before').onclick=()=>change('render');$('after').onclick=()=>change('matched');
$('wipe').onclick=()=>{$('stage').classList.toggle('wipe');$('wipe').classList.toggle('active')};
$('split').oninput=e=>$('stage').style.setProperty('--split',e.target.value+'%');
seek.oninput=()=>jump(+seek.value);
$('back').onclick=()=>jump(+seek.value-1);$('next').onclick=()=>jump(+seek.value+1);
$('play').onclick=async()=>{
  if(!phone.paused){phone.pause();render.pause()}
  else{if(phone.ended)jump(0);render.currentTime=phone.currentTime;try{await Promise.all([phone.play(),render.play()])}catch{phone.pause();render.pause();$('state').textContent='Media unavailable'}}
  update()
};
phone.onended=()=>{render.pause();update()};
onkeydown=e=>{if(e.target.matches('input,button,summary'))return;if(e.code==='Space'){e.preventDefault();$('play').click()}if(e.key==='ArrowRight')$('next').click();if(e.key==='ArrowLeft')$('back').click()};
function graph(){
  if(!result)return;
  const c=$('graph'),ctx=c.getContext('2d'),data=result.samples;
  c.width=c.clientWidth*2;c.height=120;
  for(const j of [0,2]){
    ctx.beginPath();ctx.lineWidth=2;ctx.strokeStyle=j?'#81e6c9':'#dfaa75';
    data.forEach((s,i)=>ctx.lineTo(c.width*i/(data.length-1),116-85*(s[j]+2*s[j+1])));
    ctx.stroke()
  }
}
onresize=graph;
function checks(a){
  const box=$('checks');
  box.textContent=a.probes?a.probes+' scene samples · '+a.traces+' camera traces · '+a.events.length+' flags':'Editor checks pending';
  for(const [i,why] of a.events){
    const b=document.createElement('button');b.textContent=time(i)+'  '+why;b.onclick=()=>jump(i);box.append(b)
  }
}
async function load(){
  const {report:r,audit,rules}=await (await fetch('/report')).json();checks(audit);
  if(!r.samples)return;
  stamp=Date.now();result=r;phone.src='/phone?v='+stamp;change(showing);
  $('score').textContent=pct(r.gain)+' lower error';
  $('detail').textContent=r.validationFrames+' comparison frames excluded from fitting';
  $('stats').replaceChildren();
  for(const [key,a,b] of [['Layout',r.mean[0],r.mean[2]],['Color',r.mean[1],r.mean[3]],['Motion · p95',...r.motion95]]){
    const row=document.createElement('div');row.className='row';row.textContent=key;
    const v=document.createElement('b');v.textContent=a.toFixed(3)+' → '+b.toFixed(3);row.append(v);$('stats').append(row)
  }
  $('markers').replaceChildren();
  markers=rules.landmarks.map(([i,label])=>{
    const b=document.createElement('button');b.textContent=label;
    const t=document.createElement('span');t.textContent=time(i);b.append(t);b.onclick=()=>jump(i);$('markers').append(b);return [i,b]
  });
  // Rank disjoint two-second windows so a long mismatch never fills the list.
  const worst=[];
  for(let i=0;i+60<=r.samples.length;i+=60){
    const avg=r.samples.slice(i,i+60).reduce((v,s)=>v+s[2]+2*s[3],0)/60;
    worst.push({i:i+30,avg});
  }
  $('worst').replaceChildren();
  for(const {i,avg} of worst.sort((a,b)=>b.avg-a.avg).slice(0,3)){
    const b=document.createElement('button');
    b.textContent=time(i)+'   ·   '+avg.toFixed(3)+' error';
    b.onclick=()=>jump(i);
    $('worst').append(b)
  }
  graph();update()
}
async function poll(){
  try{
    const old=state;state=await (await fetch('/state')).json();
    $('state').textContent=state.status.message||'Ready to compare';
    $('run').disabled=state.busy;
    $('connection').textContent=state.online?'Linked · '+time(state.editor.frame):'Offline';
    $('hint').hidden=state.online;
    document.querySelectorAll('[data-op]').forEach(b=>b.disabled=!state.online);
    if(state.ready&&(!result||old.busy&&!state.busy))await load()
  }catch{$('state').textContent='Review service unavailable'}
}
async function action(op){
  const res=await fetch('/action',{method:'POST',headers:{'X-Review':state.token,'Content-Type':'application/json'},body:JSON.stringify({op,frame:+seek.value})});
  if(!res.ok){$('state').textContent='Action unavailable';return}
  await poll()
}
document.querySelectorAll('[data-op]').forEach(b=>b.onclick=()=>action(b.dataset.op));
$('run').onclick=()=>action('match');
poll();setInterval(poll,2000);sync();
