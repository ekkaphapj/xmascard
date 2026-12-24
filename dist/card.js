"use strict";
const $ = id => document.getElementById(id);
const editor = $("editor"), letter = $("letter");
const to = $("to"), wish = $("wish"), from = $("from");
const suggestions = [
  "ขอให้คริสต์มาสนี้เต็มไปด้วยรอยยิ้ม\nมีคนที่รักอยู่ข้าง ๆ และมีเรื่องดี ๆ\nให้ยิ้มได้ในทุกวันของปีใหม่นะ",
  "ขอบคุณที่เป็นส่วนหนึ่งของปีนี้นะ\nขอให้ปีหน้าใจดีกับเธอ\nเหมือนที่เธอใจดีกับเราเสมอมา",
  "ขอให้ของขวัญใต้ต้นคริสต์มาสปีนี้\nเป็นเวลาพักผ่อนที่เต็มอิ่ม\nกับความสุขเล็ก ๆ ที่หาได้ทุกวัน",
  "ขอให้คืนนี้อบอุ่นหัวใจ\nและขอให้ทุกความฝันของคุณ\nค่อย ๆ เป็นจริงในปีที่กำลังจะมาถึง",
  "คริสต์มาสนี้ขอให้ได้กินของอร่อย\nนอนเต็มอิ่ม หัวเราะจนปวดแก้ม\nแล้วมาเจอกันพร้อมเรื่องสนุก ๆ อีกนะ"
];
let suggestion = 0, received = null, shareURL = "", noticeTimer;
function updateCount() {
  $("count").textContent = wish.value.length + " / " + wish.maxLength;
}
wish.value = suggestions[0];
updateCount();
$("suggest").onclick = () => {
  suggestion = (suggestion + 1 + Math.floor(Math.random()*(suggestions.length-1))) % suggestions.length;
  wish.value = suggestions[suggestion];
  wish.setCustomValidity("");
  updateCount();
};
wish.oninput = updateCount;
for (const field of [to, wish]) field.addEventListener("input", () => field.setCustomValidity(""));
for (const dialog of [editor, letter]) {
  dialog.querySelector(".close").onclick = () => dialog.close();
  dialog.addEventListener("click", e => {
    if(e.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if(e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
  });
}
function showDialog(dialog) {
  dialog.showModal();
  dialog.scrollTop = 0;
}
// Keep each message in the URL fragment so a static host never needs a guest list.
function encodeCard(card) {
  const bytes = new TextEncoder().encode(JSON.stringify(card));
  return btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
}
function decodeCard(value) {
  if(!/^[A-Za-z0-9_-]{1,4000}$/.test(value)) throw Error();
  const bytes = Uint8Array.from(atob(value.replaceAll("-","+").replaceAll("_","/")), x => x.charCodeAt(0));
  const data = JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
  if(!Array.isArray(data) || data.length !== 3 || data.some((v,i) =>
    typeof v !== "string" || v.length > [40,220,40][i] || (i<2 && !v.trim()))) throw Error();
  return data;
}
function route() {
  editor.close(); letter.close();
  received = null;
  $("error").hidden = true;
  if(location.hash.length > 1) {
    try { received = decodeCard(location.hash.slice(1)); }
    catch { $("error").hidden = false; }
  }
  document.body.classList.toggle("received", !!received);
  $("name").hidden = !received;
  $("name").textContent = received ? "ถึง " + received[0] : "";
  document.body.classList.toggle("longname", !!received && received[0].length>19);
  $("start").querySelector("span").textContent = received ? "เปิดอ่านคำอวยพร" : "สร้างการ์ดอวยพร";
}
window.addEventListener("hashchange",route);
route();
function openCard([who, words, sender], preview) {
  $("dear").textContent = "ถึง " + who;
  $("words").textContent = words;
  $("signed").textContent = sender ? "จาก " + sender : "";
  $("signed").hidden = !sender;
  $("sharing").hidden = !preview;
  $("new").hidden = preview;
  $("manual").hidden = $("notice").hidden = true;
  showDialog(letter);
}
$("start").onclick = () => received ? openCard(received,false) : showDialog(editor);
editor.querySelector("form").onsubmit = e => {
  e.preventDefault();
  for(const [field,label] of [[to,"ใส่ชื่อผู้รับ"],[wish,"เขียนคำอวยพร"]]) {
    if (!field.value.trim()) {
      field.setCustomValidity("กรุณา"+label);
      field.reportValidity(); return;
    }
  }
  const card = [to.value.trim(),wish.value.trim(),from.value.trim()];
  const url = new URL(location.href);
  url.search = "";
  url.hash = encodeCard(card);
  shareURL = url.href;
  editor.close();
  openCard(card,true);
};
$("edit").onclick = () => {letter.close();showDialog(editor)};
function notify(message) {
  clearTimeout(noticeTimer);
  $("notice").textContent = message;
  $("notice").hidden = false;
  noticeTimer = setTimeout(() => $("notice").hidden = true,2200);
}
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(shareURL);
    notify("คัดลอกลิงก์แล้ว");
  } catch {
    $("manual").value = shareURL;
    $("manual").hidden = false;
    $("manual").focus(); $("manual").select();
    notify("แตะค้างเพื่อคัดลอกลิงก์");
  }
};
$("manual").onclick = () => $("manual").select();
$("share").hidden = !navigator.share;
$("copy").classList.toggle("solo", !navigator.share);
$("share").onclick = async () => {
  try {await navigator.share({title:"Merry Christmas 2026",url:shareURL})}
  catch (e) {if(e.name !== "AbortError") notify("แชร์ไม่ได้ ลองคัดลอกลิงก์แทน");}
};
const music = document.querySelector("audio");
$("music").onclick = async () => {
  if (!music.paused) return music.pause();
  try {await music.play()}
  catch {
    $("soundMessage").hidden=false;
    setTimeout(()=> $("soundMessage").hidden=true,2400);
  }
};
for(const event of ["play","pause"]) music.addEventListener(event,()=>{
  $("music").setAttribute("aria-pressed", String(!music.paused));
  $("music").title = music.paused ? "เปิดเพลง" : "หยุดเพลง";
  $("music").setAttribute("aria-label",$("music").title);
});

// Draw light at the painted bulbs' positions in the source illustration.
const sky = $("sky"), scene = $("scene"), ctx = sky.getContext("2d");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const bulbs = [[833,346],[845,373],[811,378],[826,422],[850,416],[863,407],[785,424],
 [760,495],[742,487],[780,492],[809,481],[858,461],[909,475],[932,468],[780,530],
 [808,539],[845,546],[872,532],[936,518],[673,619],[701,609],[730,600],[766,592],
 [795,592],[819,611],[845,622],[881,630],[904,627],[946,605],[989,629],[598,721],
 [629,726],[659,720],[691,713],[712,707],[754,672],[795,660],[846,682],[877,692],
 [914,702],[948,704],[1006,712],[1043,723],[646,805],[998,814]];
const portrait = matchMedia("(max-width:64dvh)");
const phoneBulbs = [[472,566],[438,626],[470,613],[494,611],[523,622],[388,677],
 [409,704],[453,711],[502,693],[542,669],[318,783],[348,808],[394,807],[437,788],
 [533,779],[567,790],[606,778],[393,864],[432,888],[464,891],[496,882],[533,865],
 [568,854],[205,977],[235,1004],[277,997],[308,985],[333,969],[436,980],[475,1001],
 [517,1018],[558,1021],[602,1005],[643,970],[348,1079],[484,1080],[513,1100],
 [551,1117],[597,1123],[639,1122],[688,1118],[136,1146],[173,1157],[217,1155],
 [258,1147],[298,1137],[334,1120],[761,1163],[793,1140]];
let w,h,box, flakes=[], motes=[], frame, last=0, pulse=-5000;
const rand = Math.random, tau = Math.PI*2;
const glow = document.createElement("canvas");
glow.width=glow.height=128;
const g=glow.getContext("2d");
const grad=g.createRadialGradient(64,64,0,64,64,64);
grad.addColorStop(0,"#fffbea");grad.addColorStop(.11,"#ffe093cc");
grad.addColorStop(.35,"#ffab4466");grad.addColorStop(1,"#ff803000");
g.fillStyle=grad;g.fillRect(0,0,128,128);
function light(x,y,r,alpha) {
  ctx.globalAlpha=alpha;
  ctx.drawImage(glow,x-r,y-r,r*2,r*2);
}
function sparkle(x,y,s,alpha) {
  ctx.globalAlpha=alpha;
  ctx.fillStyle="#fff6cc";
  ctx.beginPath();
  ctx.moveTo(x,y-s);
  ctx.quadraticCurveTo(x+s*.08,y-s*.07,x+s*.72,y);
  ctx.quadraticCurveTo(x+s*.08,y+s*.07,x,y+s);
  ctx.quadraticCurveTo(x-s*.08,y+s*.07,x-s*.72,y);
  ctx.quadraticCurveTo(x-s*.08,y-s*.07,x,y-s);
  ctx.fill();
}
function fit() {
  w=sky.clientWidth; h=sky.clientHeight;
  box=scene.getBoundingClientRect();
  const d=Math.min(devicePixelRatio,2);
  sky.width=w*d; sky.height=h*d;ctx.setTransform(d,0,0,d,0,0);
  flakes=Array.from({length:Math.min(220,Math.floor(w*h/4900)+32)},()=>{
    const depth=rand()**2;
    return {x:rand()*w,y:rand()*h,s:.6+depth*2.25,v:14+depth*48,phase:rand()*tau,alpha:.25+rand()*.55};
  });
  restart();
}
function paint(now) {
  if(!reduce.matches) frame=requestAnimationFrame(paint);
  if(now-last<30 && last) return;
  const dt=last ? Math.min(.06,(now-last)/1000) : 0;
  last=now;
  const phone=portrait.matches;
  const t=now/1000, sx=box.width/(phone?941:1672), sy=box.height/(phone?1672:941);
  const X=x=>box.left+x*sx, Y=y=>box.top+y*sy;
  const starX=X(phone?472:837), starY=Y(phone?508:300), size=phone?sy*1.65:sy;
  ctx.clearRect(0,0,w,h);
  ctx.globalCompositeOperation="lighter";
  const age=(now-pulse)/1000;
  const wave=y=>age>2 ? 0 : Math.exp(-((age*600-(825-y))**2)/8800);
  light(starX,starY,size*(68+13*Math.sin(t*2)+wave(300)*56),.56+.24*Math.sin(t*2));
  sparkle(starX,starY,size*(19+Math.sin(t*2)*12),.76);
  (phone?phoneBulbs:bulbs).forEach(([x,y],i)=>{
    const a=(.5+.5*Math.sin(t*(1.65+i%3*.39)+i*7.67))**3;
    const active=Math.max(wave(phone?y*.64:y),a);
    light(X(x),Y(y),size*(11+active*21),.14+active*.82);
    if(active>.6) sparkle(X(x),Y(y),size*12*active,(active-.6)*2.4);
  });
  for(let i=0;i<12;i++) {
    const progress=(t*.24+i/12)%1;
    const y=starY+(460-progress*420)*size;
    const x=starX+(500-progress*440)*.63*size*Math.sin(progress*19+t*.58);
    light(x,y,size*9,Math.sin(progress*Math.PI)*.92);
  }
  motes=motes.filter(m=>t-m.start<m.life);
  for(const m of motes) {
    const a=(t-m.start)/m.life;
    const x=m.x+m.dx*(1-(1-a)**3), y=m.y+m.dy*a+90*a*a;
    light(x,y,13,1-a);sparkle(x,y,m.size*(1-a),1-a);
  }
  ctx.globalCompositeOperation="source-over";
  ctx.fillStyle="#f7faff";
  for(const f of flakes) {
    f.y+=dt*f.v; f.x+=dt*(7+Math.sin(t+f.phase)*15);
    if(f.y>h+4) {f.y=-4;f.x=rand()*w}
    if(f.x>w+5) f.x=-4;
    ctx.globalAlpha=f.alpha*(.83+.16*Math.sin(t+f.phase));
    ctx.beginPath();ctx.arc(f.x,f.y,f.s,0,tau);ctx.fill();
  }
}
function restart() {
  cancelAnimationFrame(frame);last=0;
  if(!document.hidden)paint(performance.now());
}
$("tree").onclick = e => {
  if(reduce.matches) {
    sky.style.opacity=sky.style.opacity==="0"?"1":"0";return;
  }
  pulse=performance.now();
  for(let i=0;i<36;i++) motes.push({
    x:e.detail?e.clientX:w/2,y:e.detail?e.clientY:h/2,
    start:pulse/1000,dx:(rand()-.5)*Math.min(w*.8,440),dy:-rand()*230,
    life:1+rand()*.8,size:3+rand()*8
  });
  motes=motes.slice(-144);
};
new ResizeObserver(fit).observe(scene);
window.addEventListener("resize",fit);
document.addEventListener("visibilitychange",restart);
reduce.addEventListener("change",restart);
fit();
