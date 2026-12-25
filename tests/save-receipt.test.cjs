const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.join(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
async function run(main,lb,html){
 const receipt={textContent:""},storage={setItem(k,v){storage.value=v}},ctx={document:{getElementById:()=>receipt},localStorage:storage,KEY:"test",game:{},points:4n,earned:5n,best:5n,fmt:String,console:{warn(){}}};
 vm.createContext(ctx);
 vm.runInContext(main.slice(main.indexOf("function save(){"),main.indexOf("// Session-only heuristic")),ctx);
 assert.equal(ctx.save(),true);assert.match(receipt.textContent,/기기 저장 완료/);assert.equal(JSON.parse(storage.value).best,"5");
 storage.setItem=()=>{throw Error("quota")};assert.equal(ctx.save(),false);assert.match(receipt.textContent,/기기 저장 실패/);
 const nodes=new Map(),make=()=>({textContent:"",disabled:false,append(){},replaceChildren(){},addEventListener(n,f){this[n]=f}});
 const getNode=id=>{if(!nodes.has(id))nodes.set(id,make());return nodes.get(id)};
 getNode("s2Nickname").value="tester";
 let current=null,mode="reject",saved=0,txCount=0,raw="5";
 const auth={currentUser:{uid:"test"},authStateReady:async()=>{}};
 const snap=v=>({val:()=>v});
 const mocks=[{initializeApp:()=>({}),getApps:()=>[]},{getDatabase:()=>({}),ref:(db,p)=>p,query:()=>"",orderByChild:()=>{},limitToLast:()=>{},get:async()=>snap({}),runTransaction:async(node,fn)=>{
  txCount++;assert.equal(node,"clickerLeaderboardSeason2/test");
  if(mode==="reject")throw Error("network");
  const result=fn(current);if(result!==undefined){current=result;return {committed:true,snapshot:snap(current)}}return {committed:false,snapshot:snap(current)};
 }},{getAuth:()=>auth,signInAnonymously:async()=>({user:auth.currentUser})}];
 const i=vm.createContext({document:{getElementById:getNode,createElement:make},window:{ClickerSeason2:{getBest:()=>raw,getAntiCheatStatus:()=>({review:false}),saveNow:()=>{saved++;return true}}},console:{warn(){}},mocks});
 const script=lb.replace(/import\("https:\/\/www.gstatic.com\/firebasejs\/12.1.0\/firebase-(?:app|database|auth).js"\)/g,(_,offset)=>"mocks["+ (lb.slice(0,offset).match(/import\(/g)||[]).length+"]");
 await vm.runInContext("(async()=>{"+script+"})()",i);
 await getNode("s2Submit").click();assert.match(getNode("s2ServerReceipt").textContent,/실패/);assert.match(getNode("s2Submit").textContent,/다시 등록/);
 mode="ok";await getNode("s2Submit").click();assert.match(getNode("s2ServerReceipt").textContent,/서버 확인 완료/);assert.equal(current.score,raw.padStart(101,"0"));assert.equal(saved,2);
 const previous=current;await getNode("s2Submit").click();assert.equal(current,previous);assert.match(getNode("s2ServerReceipt").textContent,/서버 확인 완료/);
 raw="9";await getNode("s2Submit").click();assert.equal(current,previous);assert.match(getNode("s2ServerReceipt").textContent,/미완료/);assert.equal(txCount,4);
 assert.match(html,/id="s2DeviceReceipt"/);assert.match(html,/id="s2ServerReceipt"/);
 console.log("SAVE RECEIPT PASS: local success/quota failure, remote failure/retry/ack/duplicate/cooldown, UI bindings");
}
if(require.main===module)run(read("assets/season2-main.js"),read("assets/season2-leaderboard.js"),read("index.html")).catch(e=>{console.error(e);process.exitCode=1});
module.exports=run;
