(()=>{
"use strict";
const KEY="formwheel_clicker_season2_save_v1";
const $=id=>document.getElementById(id);
const $first=(...ids)=>ids.map($).find(Boolean);
const fmt=n=>{n=BigInt(n);if(n<1000000000000000n)return n.toLocaleString("ko-KR");const z=n.toString();return z[0]+(z.slice(1,3)!=="00"?"."+z.slice(1,3):"")+"e"+(z.length-1)};
const fallback={version:2,points:"0",earned:"0",best:"0",clicks:0,activeMs:0,clickLevel:0,autoLevel:0,lastGrowthAt:0};
function load(){
 try{
  const value=JSON.parse(localStorage.getItem(KEY)||"null");
  if(!value||value.version!==2)return {...fallback};
  const result={...fallback};
  for(const key of ["points","earned","best"]){
   if(typeof value[key]==="string"&&/^\d{1,10000}$/.test(value[key]))result[key]=value[key];
  }
  for(const key of ["clicks","activeMs","clickLevel","autoLevel","lastGrowthAt"]){
   const n=Number(value[key]);
   if(Number.isSafeInteger(n)&&n>=0)result[key]=n;
  }
  return result;
 }catch(e){console.warn("Season 2 save could not be read; original save was not changed",e);return {...fallback}}
}
let game=load();
// Track elapsed time for display only, including while the page is closed.
// This no longer limits earnings. Legacy saves keep their original values.
function advanceGrowthClock(){
 const now=Date.now();
 if(!Number.isSafeInteger(now)||now<0)return;
 const previous=game.lastGrowthAt;
 if(previous>0&&now>previous){
  game.activeMs=Math.min(Number.MAX_SAFE_INTEGER,game.activeMs+Math.min(Number.MAX_SAFE_INTEGER-game.activeMs,now-previous));
 }
 game.lastGrowthAt=Math.max(previous,now);
}
advanceGrowthClock();
let points=BigInt(game.points),earned=BigInt(game.earned),best=BigInt(game.best);
// Balanced future upgrade costs; saved levels, scores and legacy records stay intact.
// Elapsed time is informational only; all earned points come from gameplay.
// Click power still doubles per level. The next click upgrade costs the
// equivalent of 100, 90, 80 ... minimum 40 clicks at the current power.
// Auto upgrades now start at 250 points and double in price per level.
// No migrations, refunds, or retroactive deductions are performed.
const clickGain=()=>2n**BigInt(game.clickLevel);
const autoGain=()=>game.autoLevel?2n**BigInt(Math.floor((game.autoLevel-1)/4)):0n;
const upgradeCost=(level,kind)=>{
 if(kind==="click")return BigInt(Math.max(40,100-10*level))*2n**BigInt(level);
 return 250n*2n**BigInt(level);
};
// Beyond very high total earnings, additional gains are progressively reduced.
// The minimum 1 point lets players progress without becoming mathematically stuck.
const softcapDivisor=()=>{
 const digits=earned===0n?1:earned.toString().length;
 return digits<=30?1n:10n**BigInt(Math.floor((digits-30)/4));
};
function grant(value){
 const nerfed=value/softcapDivisor();
 const add=value>0n&&nerfed===0n?1n:nerfed;
 points+=add;earned+=add;if(points>best)best=points;
 return add;
}
function save(){
 const receipt=document.getElementById("s2DeviceReceipt");
 try{
  localStorage.setItem(KEY,JSON.stringify({...game,points:points.toString(),earned:earned.toString(),best:best.toString()}));
  const message="기기 저장 완료 · 최고점 "+fmt(best);
  if(receipt&&receipt.textContent!==message)receipt.textContent=message;
  return true;
 }catch(e){
  console.warn("Season 2 save failed",e);
  const message="기기 저장 실패 · 저장 공간/브라우저 설정 확인";
  if(receipt&&receipt.textContent!==message)receipt.textContent=message;
  return false;
 }
}
// Session-only heuristic: never deletes points, achievements, or saved progress.
// This is advisory client-side detection, NOT proof of a human or server verification.
const antiCheat={times:[],intervals:[],suspicion:0,held:false,lastWarning:0,anchor:null,repeats:0,waitUntil:0};
function inspectClick(event){
 const now=performance.now();
 if(event.isTrusted===false){antiCheat.suspicion=Math.min(100,antiCheat.suspicion+50);return false;}
 if(document.visibilityState==="hidden"){antiCheat.suspicion=Math.min(100,antiCheat.suspicion+30);return false;}
 if(now<antiCheat.waitUntil)return false;
 if(event.detail>0){
  const p={x:event.clientX,y:event.clientY};
  const a=antiCheat.anchor;
  if(a&&Math.hypot(p.x-a.x,p.y-a.y)<=2)antiCheat.repeats++;
  else{antiCheat.anchor=p;antiCheat.repeats=1;}
  if(antiCheat.repeats>=45&&now>=challenge.cooldownUntil){
   challenge.lastTouch=p;showChallenge();return false;
  }
 }
 const recent=antiCheat.times;
 const previous=recent.length?recent[recent.length-1]:null;
 recent.push(now);
 while(recent.length&&recent[0]<now-4000)recent.shift();
 if(previous!==null){
  const interval=now-previous;
  antiCheat.intervals.push(interval);
  if(antiCheat.intervals.length>40)antiCheat.intervals.shift();
 }
 if(antiCheat.intervals.length>=20){
  const samples=antiCheat.intervals.slice(-20);
  const mean=samples.reduce((a,b)=>a+b,0)/samples.length;
  if(mean>=10&&mean<=1000&&samples.every(v=>Math.abs(v-mean)<=2)){
   antiCheat.waitUntil=now+1000;
   antiCheat.times=[];antiCheat.intervals=[];
   setMessage("⏳ 1초 정도 기다려 주세요!");
   setTimeout(()=>{if(!penaltyActive()&&!challenge.active&&performance.now()>=antiCheat.waitUntil)setMessage("✅ 다시 클릭할 수 있어요.");},1050);
   return false;
  }
 }
 // Click rates alone are not evidence of automation; use multiple signals.
 if(recent.length>=120&&now-recent[0]<4000)antiCheat.suspicion+=8;
 if(antiCheat.intervals.length>=30){
  const samples=antiCheat.intervals.slice(-30);
  const mean=samples.reduce((a,b)=>a+b,0)/samples.length;
  const variance=samples.reduce((a,b)=>a+(b-mean)**2,0)/samples.length;
  if(mean>=20&&mean<=120&&Math.sqrt(variance)<1.5)antiCheat.suspicion+=3;
 }
 antiCheat.suspicion=Math.min(100,Math.max(0,antiCheat.suspicion-0.15));
 if(antiCheat.suspicion>=85){antiCheat.held=true;showChallenge();}
 return true;
}
// Human confirmation is session-only. Never removes saved progress.
const challenge={active:false,lastPointer:null,lastTouch:null,openedAt:0,needsFreshMove:true,cooldownUntil:0,element:null};
const penaltyKey="formwheel_clicker_s2_penalty_until";
let penaltyUntil=0,repeatStarted=null,repeatLast=null;
function readPenalty(){
 try{const n=Number(localStorage.getItem(penaltyKey));if(Number.isFinite(n)&&n>Date.now())penaltyUntil=Math.max(penaltyUntil,Math.min(n,Date.now()+600000));}catch{}
}
readPenalty();
function penaltyActive(){return Date.now()<penaltyUntil;}
function penaltyMessage(){
 const seconds=Math.max(0,Math.ceil((penaltyUntil-Date.now())/1000));
 setMessage("🛡️ 반복 입력 정지 · "+Math.floor(seconds/60)+"분 "+String(seconds%60).padStart(2,"0")+"초 남음");
}
function recordBlockedClick(){
 const now=performance.now();
 if(repeatLast===null||now-repeatLast>750)repeatStarted=now;
 repeatLast=now;
 if(now-repeatStarted<5000)return;
 penaltyUntil=Date.now()+600000;
 try{localStorage.setItem(penaltyKey,String(penaltyUntil));}catch{}
 challenge.active=false;challenge.element?.remove();challenge.element=null;
 antiCheat.times=[];antiCheat.intervals=[];antiCheat.anchor=null;antiCheat.repeats=0;antiCheat.suspicion=0;
 repeatStarted=null;repeatLast=null;penaltyMessage();
}
window.addEventListener("storage",e=>{if(e.key===penaltyKey)readPenalty();});
document.addEventListener("pointermove",e=>{if(e.isTrusted)challenge.lastPointer={x:e.clientX,y:e.clientY};},{passive:true});
document.addEventListener("pointerdown",e=>{if(e.isTrusted){challenge.lastTouch={x:e.clientX,y:e.clientY};if(challenge.active&&performance.now()>challenge.openedAt+250)challenge.needsFreshMove=false;}},{passive:true});
function showChallenge(){
 if(challenge.active||performance.now()<challenge.cooldownUntil)return;
 setMessage("🛡️ 다른 위치의 확인 버튼을 눌러 주세요!");
 repeatStarted=null;repeatLast=null;
 challenge.active=true;challenge.openedAt=performance.now();challenge.needsFreshMove=true;
 const panel=document.createElement("div");challenge.element=panel;
 panel.setAttribute("role","dialog");panel.setAttribute("aria-label","입력 확인");
 panel.style.cssText="position:fixed;z-index:2147483000;padding:14px;background:#fff;color:#232044;border:2px solid #6753ca;border-radius:16px;box-shadow:0 8px 30px #15123d55;max-width:calc(100vw - 24px);width:210px;text-align:center;font:600 14px system-ui";
 const title=document.createElement("div");title.textContent="🛡️ 입력 확인";title.style.marginBottom="10px";
 const button=document.createElement("button");button.type="button";button.textContent="오토가 아닙니다";button.style.cssText="min-height:48px;width:100%;border:0;border-radius:10px;background:#5540b5;color:white;font:700 15px system-ui;cursor:pointer";
 panel.append(title,button);document.body.append(panel);
 const rect=panel.getBoundingClientRect(),clickRect=$("clickButton").getBoundingClientRect();
 const w=innerWidth,h=innerHeight,margin=12;
 const avoid=[challenge.lastPointer,challenge.lastTouch].filter(Boolean);
 const overlaps=(x,y)=>x<clickRect.right+24&&x+rect.width>clickRect.left-24&&y<clickRect.bottom+24&&y+rect.height>clickRect.top-24;
 let candidates=[];
 for(let i=0;i<90;i++){
  const x=margin+Math.random()*Math.max(0,w-rect.width-margin*2);
  const y=margin+Math.random()*Math.max(0,h-rect.height-margin*2);
  const distance=avoid.length?Math.min(...avoid.map(p=>Math.hypot(Math.max(x-p.x,0,p.x-x-rect.width),Math.max(y-p.y,0,p.y-y-rect.height)))):999;
  if(!overlaps(x,y))candidates.push({x,y,distance});
 }
 candidates.sort((a,b)=>b.distance-a.distance);
 const pos=candidates.find(p=>p.distance>=120)||candidates[0]||{x:margin,y:margin};
 panel.style.left=pos.x+"px";panel.style.top=pos.y+"px";
 button.addEventListener("click",e=>{
  if(penaltyActive()||!e.isTrusted||performance.now()-challenge.openedAt<350||(e.detail!==0&&challenge.needsFreshMove))return;
  challenge.active=false;challenge.cooldownUntil=performance.now()+1000;
  antiCheat.suspicion=0;antiCheat.times=[];antiCheat.intervals=[];antiCheat.anchor=null;antiCheat.repeats=0;
  panel.remove();challenge.element=null;setMessage("✅ 확인 완료! 계속 플레이할 수 있어요.");
 });
}
function antiCheatStatus(){return {review:antiCheat.held,level:antiCheat.suspicion>=60?"review":antiCheat.suspicion>=30?"watch":"normal"};}
let lastFrame=performance.now(),elapsedSave=0,autoRemainder=0n;
function render(){
 $("score").textContent=fmt(points);
 $("score").title=points.toString();
 $("totalClicks").textContent=game.clicks.toLocaleString("ko-KR");
 $("highScore").textContent=fmt(best);
 $("clickPowerText").textContent="+"+fmt(clickGain());
 $("power").textContent=fmt(clickGain());
 $("auto").textContent=fmt(autoGain())+" /초";
 $("multi").textContent="극악 난이도";
 const c=upgradeCost(game.clickLevel,"click"),a=upgradeCost(game.autoLevel,"auto");
 $("powerPrice").textContent=fmt(c);$("autoPrice").textContent=fmt(a);
 $("powerDesc").textContent="레벨 "+game.clickLevel+" · 클릭당 "+fmt(clickGain())+" 점";
 $("autoDesc").textContent="레벨 "+game.autoLevel+" · 초당 "+fmt(autoGain())+" 점";
 $("powerUpgrade").disabled=points<c;
 $("autoUpgrade").disabled=points<a;
 for(const [id,cost] of [["powerProgress",c],["autoProgress",a]]){
  const bar=$(id);if(bar)bar.value=Number(points>=cost?1000n:points*1000n/cost)/10;
 }
 const seconds=Math.floor(game.activeMs/1000),time=Math.floor(seconds/3600)+"시간 "+Math.floor(seconds%3600/60)+"분 "+seconds%60+"초";
 $("phaseLevel").textContent=time;
 $("phasePrice").textContent=fmt(earned);
 $("phaseNote").textContent="플레이 중 획득한 누적 점수야. 시간이나 1e100으로 성장이 제한되지 않아.";
}
function setMessage(t){$("bonusText").textContent=t}
function buy(kind){
 const k=kind==="click"?"clickLevel":"autoLevel";
 const cost=upgradeCost(game[k],kind);
 if(points<cost){setMessage("점수가 부족해!");return;}
 points-=cost;
 game[k]++;
 setMessage((kind==="click"?"클릭 파워":"자동 클릭")+" 1레벨 강화!");
 render();save();
}
$("clickButton").addEventListener("click",(event)=>{
 if(penaltyActive()){penaltyMessage();return;}
 if(challenge.active){recordBlockedClick();return;}
 if(!inspectClick(event)){if(!challenge.active&&performance.now()>=antiCheat.waitUntil)setMessage("🛡️ 신뢰할 수 없는 입력은 점수에 반영하지 않았어요.");return;}
 if(challenge.active)return;
 if(antiCheat.held&&performance.now()-antiCheat.lastWarning>12000){antiCheat.lastWarning=performance.now();setMessage("🛡️ 입력 패턴 확인이 필요해요. 플레이 기록은 유지되지만 이번 세션의 순위 등록은 보류됩니다.");}
 grant(clickGain());game.clicks++;
 setMessage("");
 render();save();
});
$("powerUpgrade").addEventListener("click",()=>buy("click"));
$("autoUpgrade").addEventListener("click",()=>buy("auto"));
function tick(){
 if(penaltyActive())penaltyMessage();else if(penaltyUntil){penaltyUntil=0;setMessage("✅ 정지 종료! 다시 클릭할 수 있어요.");}
 const now=performance.now();
 const elapsed=Math.max(0,Math.min(2000,now-lastFrame));
 lastFrame=now;
 advanceGrowthClock();
 if(document.visibilityState==="visible"&&game.autoLevel>0){
  const production=autoGain()*BigInt(Math.floor(elapsed))+autoRemainder;
  autoRemainder=production%1000n;
  grant(production/1000n);
 }
 elapsedSave+=elapsed;render();
 if(elapsedSave>=5000){elapsedSave=0;save()}
}
// Season 2 community leaderboard only reads the local game state.
// It cannot change the score, upgrades, or legacy leaderboard. saveNow persists current progress only.
window.ClickerSeason2={
 getBest:()=>best.toString(),
 saveNow:save,
 getClicks:()=>String(game.clicks),
 getActiveMs:()=>Math.floor(game.activeMs),
 getAntiCheatStatus:antiCheatStatus,
 format:fmt
};
document.addEventListener("visibilitychange",()=>{advanceGrowthClock();lastFrame=performance.now();render();save()});
window.addEventListener("pagehide",()=>{advanceGrowthClock();save()});
setInterval(tick,1000);
render();
save();
})();