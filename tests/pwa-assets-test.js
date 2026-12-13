const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),events={},deleted=[],cached=new Map();
let addedAssets=[],forcedActivations=0,inPlaceClaims=0;const oldCaches=['social-quiz-v11-7-1-ipad-layout-r1','social-quiz-v9-10','social-quiz-v11-0','social-quiz-v11-1','social-quiz-v11-2','social-quiz-v11-2-map3d-p1','social-quiz-v11-2-map3d-p2','social-quiz-v11-2-map3d-p3','social-quiz-v11-2-map3d-p4','social-quiz-v11-2-map3d-p5','social-quiz-v11-2-map3d-p5-r1','social-quiz-v11-3-countdown','social-quiz-v11-7-diagram-audit-r1'];
const ctx={self:{addEventListener:(name,fn)=>events[name]=fn,skipWaiting:async()=>{forcedActivations++},clients:{claim:async()=>{inPlaceClaims++}}},caches:{open:async()=>({addAll:async requests=>{addedAssets=requests.map(x=>x.url);for(const asset of addedAssets){const p=path.join(root,asset.split('?')[0]==='./'?'index.html':asset.split('?')[0]);assert(fs.existsSync(p),`オフライン資産が存在: ${asset}`);cached.set(asset,true)}}}),keys:async()=>[...oldCaches,'social-quiz-v11-3-countdown-exam-r1','social-quiz-v11-3-countdown-exam-r2','social-quiz-v11-3-countdown-exam-r3','social-quiz-v11-4-lower-complete-r1','social-quiz-v11-5-question-figures-r1','social-quiz-v11-5-reading-figures-r2','another-app-cache'],delete:async key=>deleted.push(key)},Request:class{constructor(url,options){this.url=url;this.cache=options.cache}},URL,console};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'sw.js'),'utf8'),ctx);
(async()=>{
  let pending;events.install({waitUntil:p=>pending=p});await pending;
  for(const m of html.matchAll(/<script src="([^"]+)"/g))assert(cached.has(m[1]),`HTMLとキャッシュのURL一致: ${m[1]}`);
  const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
  const weeklyIndex=scripts.findIndex(src=>src.startsWith('./weekly-review.js?'));
  assert(weeklyIndex>=0&&weeklyIndex<scripts.findIndex(src=>src.startsWith('./app.js?')),'復習スクリプトをapp.jsより先に読み込む');
  for(const m of html.matchAll(/<link rel="(?:stylesheet|apple-touch-icon)" href="([^"]+)"/g))assert(cached.has(m[1]),`CSS・アイコンとキャッシュのURL一致: ${m[1]}`);
  for(const asset of ['./styles.css?v=20261016-v11-7-1-r1','./countdown.js?v=20260926-v11-3-r1','./app.js?v=20261006-v11-7-r1'])assert(cached.has(asset),`更新資産を先読み: ${asset}`);
  for(const icon of JSON.parse(fs.readFileSync(path.join(root,'manifest.webmanifest'),'utf8')).icons)assert(cached.has(icon.src));
  assert(addedAssets.some(x=>x.includes('lower-questions.js')));
  events.activate({waitUntil:p=>pending=p});await pending;
  assert.deepStrictEqual(deleted,[...oldCaches,'social-quiz-v11-3-countdown-exam-r1','social-quiz-v11-3-countdown-exam-r2','social-quiz-v11-3-countdown-exam-r3','social-quiz-v11-4-lower-complete-r1','social-quiz-v11-5-question-figures-r1','social-quiz-v11-5-reading-figures-r2'],'このアプリの旧キャッシュだけ削除');
  assert.equal(forcedActivations,0,'新バージョンは学習中の旧ページを引き継がない');
  assert.equal(inPlaceClaims,0,'初回読み込みの表示中にも強制で制御しない');
  const registration=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('serviceWorker.register'));
  assert(registration,'PWA の登録処理がある');
  const listeners={},registrations=[],updates=[];
  let reloads=0;
  vm.runInNewContext(registration,{window:{addEventListener:(k,fn)=>listeners[k]=fn},navigator:{serviceWorker:{
    addEventListener:(k,fn)=>listeners[k]=fn,
    register:async(url,options)=>{registrations.push([url,options.updateViaCache]);return{update:async()=>updates.push(true)}}
  }},location:{reload:()=>{reloads++}},console});
  await listeners.load();
  if(listeners.controllerchange) listeners.controllerchange();
  assert.deepStrictEqual(registrations,[['./sw.js','none']],'通常の更新確認は継続');
  assert.equal(updates.length,1);
  assert.equal(reloads,0,'制御切り替えで再読み込みしない');
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.strictEqual(new Set(ids).size,ids.length,'DOM ID重複なし');
  console.log('PASS: PWA資産の存在・HTML/manifestとのURL一致・旧キャッシュ更新対象（実ブラウザーのオフライン動作は未検証）');
})().catch(e=>{console.error(e);process.exitCode=1});
