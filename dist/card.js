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
  beginIntro(false);
}
window.addEventListener("hashchange",route);
function openCard([who, words, sender]) {
  $("dear").textContent = "ถึง " + who;
  $("words").textContent = words;
  $("signed").textContent = sender ? "จาก " + sender : "";
  $("signed").hidden = !sender;
  $("watch").href = shareURL;
  $("manual").hidden = $("notice").hidden = true;
  showDialog(letter);
}
$("start").onclick = () => showDialog(editor);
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
  openCard(card);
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
let quiet=false, blocked=false, playRequest=0, syncing=false, waitUntil=0;
function updateMusic() {
  const playing=!music.paused;
  $("music").setAttribute("aria-pressed", String(playing));
  $("music").title = playing ? "หยุดเพลง" : "เปิดเพลง";
  $("music").setAttribute("aria-label",$("music").title);
  $("withMusic").hidden=!blocked || !received || !greeting.hidden;
  $("replay").querySelector("span").textContent=blocked?"ดูพร้อมเพลง":"ดูอีกครั้ง";
}
function stopMusic() {
  playRequest++;
  if (intro) intro.followMusic=false;
  syncing=blocked=false;
  music.pause();
  updateMusic();
}
async function playMusic({rewind=false, automatic=false}={}) {
  const request=++playRequest;
  blocked=false;
  syncing=rewind;
  waitUntil=performance.now()+1500;
  updateMusic();
  try {
    if(rewind && music.currentTime) music.currentTime=0;
    await music.play();
  } catch(error) {
    if(request!==playRequest) return;
    blocked=automatic && error.name==="NotAllowedError";
    if(!blocked && error.name!=="AbortError"){
      $("soundMessage").hidden=false;
      setTimeout(()=> $("soundMessage").hidden=true,2600);
    }
  } finally {
    if(request===playRequest) {
      syncing=false;
      updateMusic();
    }
  }
}
$("music").onclick = () => {
  quiet=!music.paused;
  if(quiet) return stopMusic();
  if(blocked && received && greeting.hidden) beginIntro(true);
  else playMusic();
};
for(const event of ["play","pause"]) music.addEventListener(event,updateMusic);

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
const picture = scene.querySelector("img");
const greeting = $("greeting");
const clamp = v => Math.min(1, Math.max(0,v));
const smooth = v => { const k=clamp(v); return k*k*(3-2*k) };
let intro=null, shadow=null;

// A light mask follows the outline of the tree. Hide the painted warm bulbs
// more strongly than the red baubles, snow and needles around them.
function makeShadow(phone) {
  const [left,top,width,height] = phone ? [0,340,941,1080] : [456,194,760,676];
  const layer = document.createElement("canvas");
  layer.width=width; layer.height=height;
  const brush=layer.getContext("2d");
  brush.drawImage(picture,left,top,width,height,0,0,width,height);
  const pixels=brush.getImageData(0,0,width,height), data=pixels.data;
  const peak=phone?508:300, base=phone?1200:753, middle=phone?472:837;
  for(let y=0;y<height;y++) {
    const level=(y+top-peak)/(base-peak);
    const radius=.068+.51*clamp(level);
    const fade=smooth((1.26-level)/.18);
    for(let x=0;x<width;x++) {
      const i=(y*width+x)*4, dx=Math.abs(x+left-middle)/(base-peak);
      const cone=smooth((radius+.065-dx)/.1)*smooth((level+.09)/.11)*fade;
      const tip=smooth(1-(dx*dx+level*level)/.038);
      const r=data[i], green=data[i+1], b=data[i+2];
      const warm=clamp((r-b+12)/60)*clamp((green-45)/100);
      const bright=clamp((Math.min(r,green)-182)/50);
      const strength=Math.max(cone,tip);
      const dim=Math.max(.43*cone,.68*tip, strength*Math.max(warm,bright)*.96);
      const ambient=tip*(1-smooth((level-.05)/.1));
      data[i]=3+ambient*5; data[i+1]=16+ambient*16; data[i+2]=44+ambient*37;
      data[i+3]=255*dim;
    }
  }
  brush.putImageData(pixels,0,0);
  return {layer,left,top,phone};
}
function beginIntro(gesture) {
  stopMusic();
  document.body.classList.toggle("loading",!!received);
  greeting.hidden=true;
  greeting.classList.remove("instant");
  $("skip").hidden=!received;
  $("tree").disabled=!!received;
  intro=null; motes=[]; pulse=-5000;
  sky.style.opacity="";
  if(received) {
    music.preload="auto";
    const santaImage=new Image();
    santaImage.src="santa.webp";
    const [person,words,sender]=received;
    $("name").textContent="ถึง "+person;
    $("signature").textContent=sender?"จาก "+sender:"";
    $("signature").hidden=!sender;
    $("greetingText").replaceChildren();
    const lines=words.split("\n");
    lines.forEach((line,i)=>{
      const span=document.createElement("span");
      span.textContent=line;
      span.style.setProperty("--delay",Math.min(i*.21,.9)+"s");
      if(i) $("greetingText").append(document.createElement("br"));
      $("greetingText").append(span);
    });
    $("signature").style.setProperty("--delay",Math.min(lines.length*.21,1)+"s");
    intro={time:0,ready:false,followMusic:false,lastSound:0,stalled:0};
    if(gesture || picture.complete) startSound(gesture);
    if(reduce.matches || (picture.complete && !picture.naturalWidth)) showGreeting(true);
  }
  fit();
  document.documentElement.classList.remove("waiting");
}
function startSound(gesture) {
  if(!received || !intro || intro.ready) return;
  intro.ready=true;
  if(!quiet) {
    intro.followMusic=true;
    playMusic({rewind:true,automatic:!gesture});
  }
}
// Let the audio clock drive the lights. Fall back to elapsed time if a
// browser blocks playback, the network stalls or the listener mutes.
function advanceIntro(now,dt) {
  if(syncing && now<waitUntil) return;
  if(intro.followMusic && !music.paused && !syncing) {
    const time=music.currentTime;
    intro.stalled=time===intro.lastSound ? intro.stalled+dt : 0;
    intro.lastSound=time;
    if(intro.stalled<1) {
      intro.time=Math.max(intro.time,Math.min(time,intro.time+.14));
      return;
    }
  }
  intro.followMusic=false;
  intro.time+=dt;
}
function showGreeting(instant) {
  if(!received) return;
  document.body.classList.remove("loading");
  if(instant) intro=null;
  $("tree").disabled=false;
  $("skip").hidden=true;
  greeting.classList.toggle("instant",instant);
  greeting.hidden=false;
  updateMusic();
  $("messageArea").scrollTop=0;
}
$("skip").onclick=()=>{showGreeting(true);restart()};
$("withMusic").onclick=$("replay").onclick=()=>beginIntro(true);
picture.addEventListener("load",()=>startSound(false));
picture.addEventListener("error",()=>showGreeting(true));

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
  const dt=last ? Math.max(0,Math.min(.1,(now-last)/1000)) : 0;
  last=now;
  const phone=portrait.matches;
  const t=now/1000, sx=box.width/(phone?941:1672), sy=box.height/(phone?1672:941);
  const X=x=>box.left+x*sx, Y=y=>box.top+y*sy;
  const starX=X(phone?472:837), starY=Y(phone?508:300), size=phone?sy*1.65:sy;
  ctx.clearRect(0,0,w,h);
  if(intro && picture.complete && picture.naturalWidth) {
    if(!intro.ready) startSound(false);
    advanceIntro(now,dt);
    if(intro.time>=4.15 && greeting.hidden) showGreeting(false);
    if(intro.time>6) intro=null;
  }
  const elapsed=intro?intro.time:10;
  const bottom=phone?1230:805, tip=phone?508:300;
  const front=bottom-(bottom-tip)*(elapsed-.43)/3.22;
  const level=y=>smooth((y-front)/(bottom-tip)*12+.5);
  const star=smooth((elapsed-3.53)/.5);
  const flash=Math.exp(-(((elapsed-3.93)/.36)**2));
  if(elapsed<4.05 && picture.complete && picture.naturalWidth) {
    if(!shadow || shadow.phone!==phone) shadow=makeShadow(phone);
    document.body.classList.remove("loading");
    const {layer,left,top}=shadow;
    ctx.globalCompositeOperation="source-over";
    ctx.globalAlpha=1;
    ctx.drawImage(layer,X(left),Y(top),layer.width*sx,layer.height*sy);
    // Remove the shadow below a feathered wave, keeping the star dark until last.
    const edge=Y(Math.max(front,tip+(bottom-tip)*.08)), feather=42*size;
    const clear=ctx.createLinearGradient(0,edge-feather,0,edge+feather);
    clear.addColorStop(0,"rgba(0,0,0,"+star+")");
    clear.addColorStop(1,"black");
    ctx.globalCompositeOperation="destination-out";
    ctx.fillStyle=clear;
    ctx.fillRect(0,0,w,h);
  }
  ctx.globalCompositeOperation="lighter";
  const age=(now-pulse)/1000;
  const wave=y=>age>2 ? 0 : Math.exp(-((age*600-(825-y))**2)/8800);
  light(starX,starY,size*(68+13*Math.sin(t*2)+wave(300)*56+flash*110),star*(.56+.24*Math.sin(t*2)));
  sparkle(starX,starY,size*(19+Math.sin(t*2)*12+flash*43),star*(.76-.24*flash));
  if(elapsed>3.72 && elapsed<5.95) {
    const k=(elapsed-3.72)/2.23;
    for(let i=0;i<44;i++) {
      const angle=i*2.4, radius=(1-(1-k)**4)*size*(49+i%9*14);
      const x=starX+Math.cos(angle)*radius,y=starY+Math.sin(angle)*radius*.69+k*k*size*110;
      const opacity=smooth(k*9)*(1-k)**1.5;
      light(x,y,10*size,opacity);
      sparkle(x,y,size*(3+i%6),opacity);
    }
  }
  (phone?phoneBulbs:bulbs).forEach(([x,y],i)=>{
    const lit=level(y);
    if(!lit)return;
    const a=(.5+.5*Math.sin(t*(1.65+i%3*.39)+i*7.67))**3;
    const ignite=Math.exp(-(((front-y)/(bottom-tip)*11+.55)**2));
    const active=Math.max(wave(phone?y*.64:y),a,ignite);
    light(X(x),Y(y),size*(11+active*21+ignite*14),lit*(.14+active*.82));
    if(active>.6) sparkle(X(x),Y(y),size*(12+ignite*3)*active,lit*(active-.6)*2.4);
  });
  for(let i=0;i<12;i++) {
    const progress=(t*.24+i/12)%1;
    const y=starY+(460-progress*420)*size;
    const x=starX+(500-progress*440)*.63*size*Math.sin(progress*19+t*.58);
    light(x,y,size*9,Math.sin(progress*Math.PI)*.92*level((y-box.top)/sy));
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
reduce.addEventListener("change",()=>{
  if(reduce.matches && received) showGreeting(true);
  restart();
});
route();
