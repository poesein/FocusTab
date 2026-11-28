import test from 'node:test';
import assert from 'node:assert/strict';
import { FocusEngine } from '../src/engine.mjs';
import { StrictAccess } from '../src/strict-access.mjs';
import { strictRules, strictSite, nextMidnight } from '../src/strict-sites.mjs';
import { NewsArticles } from '../src/news-articles.mjs';
import { reservePass, describePassBudget } from '../src/pass-budget.mjs';
import { DEFAULTS } from '../src/config.mjs';
import { chromeMock } from './chrome-mock.mjs';

const video='https://www.bilibili.com/video/BV1zg411777p/';
const answer='https://www.zhihu.com/question/123/answer/456';
const feed='https://tophub.today/';
const article='https://publisher.example/articles/first?utm_medium=feed';
const sender = {id:'focus-test', tab:{id:1}, url:'chrome-extension://focus-test/blocked.html'};
async function setup({verify, used=0, session={}, config={}, feedback=[]}={}) {
  let now = new Date(2026,10,28,12).getTime();
  const local = {focusConfig:{aiEnabled:true,allowMinutes:20,passDailyMinutes:60,
    passCooldownMinutes:5, ...config}, focusFeedback:feedback,
    focusPassBudget:{day:'2026-11-28',usedMinutes:used,lastPassEnds:0}};
  const {api,state}=chromeMock({local,session});
  const engine=new FocusEngine(api, fn=>fn(), ()=>now);
  const guard=new StrictAccess(engine,verify || (async()=>({label:'related'})));
  engine.siteProtection=guard;
  await engine.init(); await guard.init();
  return {api,state,engine,guard,tick:ms=>{now+=ms;},now:()=>now,
    grant:(url=video)=>engine.dispatch({type:'focus:pass',payload:{url}},sender)};
}

test('strict defaults cover direct, mobile, alternate routes and subdomains, with narrow academic and search exceptions',()=>{
  for(const url of [video,answer,feed,'https://live.bilibili.com/123',
    'https://zhuanlan.zhihu.com/p/123','https://b23.tv/123','https://news.qq.com/a/12',
    'https://www.ablesci.com/tophot?ref=1','https://www.163.com/news/story',
    'https://www.sohu.com/a/123','https://www.163.com/dy/article/123',
    'https://new.qq.com/rain/a/123','https://view.inews.qq.com/a/123',
    'https://www.bilibili.com./video/BV1','https://user@www.bilibili.com/video/BV1']){
    assert.ok(strictSite(url),url);
    assert.ok(strictRules('chrome-extension://test/').some(r=>new RegExp(r.condition.regexFilter,'i').test(url)),url);
  }
  for(const url of ['https://www.ablesci.com/scholar/paper','https://www.ablesci.com/tophotology',
    'https://weread.qq.com/','https://bilibili.com.example.com/','https://www.google.com/search?q=bilibili',
    'https://unrelated.example/news','https://www.sohu.com/account','https://www.163.com/mail']) assert.equal(strictSite(url),false,url);
});

test('no setting/old correction/re-label or paid pass from another site opens a mandatory site without proof',async()=>{
  const f=await setup({feedback:[{label:'related',active:true,created:Date.now(),remember:true}],
    config:{blockFeeds:false,disabledRules:['zhihu','bilibili'],analysisHosts:[],aiAction:'remind'}});
  assert.equal(f.engine.feedback.length,0);
  for(const label of ['related','uncertain']) await assert.rejects(
    f.engine.dispatch({type:'focus:feedback',payload:{label,remember:true}},sender),/不能放行/);
  await f.engine.dispatch({ type:'focus:config',payload:{blockFeeds:true} },{});
  await f.grant('https://www.youtube.com/feed/trending');
  assert.ok(f.engine.hasGlobalPass());
  assert.equal(f.guard.deadline(),0);
  assert.ok(f.state.dynamic.filter(r=>r.id>=60000).every(r=>r.priority>10));
  assert.equal(f.api.storage.local.data.focusPassBudget.usedMinutes,20);
});

test('a failed generation, AI off, or NAS rate limit refuses approval before spending minutes',async()=>{
  let attempts=0;
  const f=await setup({verify:async()=>{attempts++;throw new Error('offline')}});
  await assert.rejects(f.grant(),/模型核验失败/);
  assert.equal(f.guard.deadline(),0);
  assert.equal(f.api.storage.local.data.focusPassBudget.usedMinutes,0);
  await assert.rejects(f.grant(),/核验时间/);
  f.engine.config.aiEnabled=false;
  await assert.rejects(f.grant(),/内容判断已关闭/);
  assert.equal(attempts,1);
});

test('old paid leases need a current receipt, freeze once expired and keep shared cooldown and daily debit across restart',async()=>{
  const f=await setup({used:40});
  const result=await f.grant();
  assert.equal(f.api.storage.local.data.focusPassBudget.usedMinutes,60);
  assert.equal(f.guard.deadline(),f.now()+5*60000);
  const recycled=await f.grant(answer);
  assert.equal(recycled.reused,true);assert.equal(recycled.until,result.until);
  for(const [id,url] of [[2,video],[3,answer],[4,'https://www.ablesci.com/scholar']]){
    f.state.tabs.set(id,{id,url,windowId:2,active:false,title:''});
  }
  for(let i=0;i<3;i++){ f.tick(4.5*60000);await f.guard.heartbeat(); }
  const restarted=new FocusEngine(f.api,fn=>fn(),f.now);
  const next=new StrictAccess(restarted,async()=>({label:'related'}));restarted.siteProtection=next;
  await restarted.init();await next.init();
  assert.ok(next.deadline()>f.now());
  f.tick(result.until-f.now());
  await next.heartbeat(); await restarted.reconcile({analyze:false});
  assert.equal(next.deadline(),0);
  for(const id of [2,3]) assert.match(f.state.tabs.get(id).url,/blocked\.html/);
  assert.equal(f.state.tabs.get(4).url,'https://www.ablesci.com/scholar');
  assert.equal(restarted.passBudget().usedMinutes,60);
  await assert.rejects(restarted.dispatch({type:'focus:pass',payload:{url:video}},sender),/额度已用完/);
});

test('renewal outage reblocks an open background video during the paid window, preserving the debit',async()=>{
  let calls=0;
  const f=await setup({verify:async()=>{if(++calls>1)throw new Error('unavailable');return {label:'related'};}});
  await f.grant(); f.state.tabs.set(2,{id:2,url:video,active:false,windowId:4});
  f.tick(4.5*60000); await f.guard.heartbeat();
  assert.equal(f.guard.deadline(),0);
  assert.match(f.state.tabs.get(2).url,/blocked\.html/);
  assert.equal(f.api.storage.local.data.focusPassBudget.usedMinutes,20);
  assert.ok(f.state.dynamic.filter(r=>r.id>=60000).every(r=>r.priority===20));
});

test('midnight and the last fraction of a minute never create uncharged time on the next day',()=>{
  const now=new Date(2026,10,28,23,58,30).getTime();
  const c={...DEFAULTS,passCooldownMinutes:5};
  const r=reservePass(c,null,now);
  assert.equal(r.minutes,1); assert.ok(r.until<nextMidnight(now));
  assert.equal(describePassBudget(c,null,nextMidnight(now)-1000).canGrant,false);
  assert.equal(describePassBudget(c,r.next,nextMidnight(now)).canGrant,false);
});

test('only articles reached through a news entry follow the shared policy; query changes and worker restart retain the rule',async()=>{
  const f=await setup();
  const tab=(id,url)=>({id,url,active:false,windowId:2,title:''});
  f.state.tabs.set(2,tab(2,feed));f.state.tabs.set(3,tab(3,article));
  await f.guard.navigation({sourceTabId:2,sourceFrameId:0,tabId:3,url:article},true);
  assert.match(f.state.tabs.get(3).url,/blocked\.html/);
  assert.equal(f.guard.covers(article.replace('utm_medium=feed','ref=direct')),true);
  assert.equal(f.guard.covers('https://publisher.example/other'),false);
  const stored=JSON.stringify(f.api.storage.local.data.focusNewsArticles);
  assert.ok(!stored.includes('utm_'));
  const recovered=new NewsArticles(f.api,f.now); await recovered.init(); assert.ok(recovered.covers(article));
  f.state.tabs.set(2,tab(2,feed));await f.guard.articles.committed({tabId:2,frameId:0,url:feed,transitionType:'typed'});
  const direct='https://unrelated.example/typed';
  f.state.tabs.set(2,tab(2,direct));await f.guard.navigation({tabId:2,frameId:0,url:direct,transitionType:'typed'});
  assert.equal(f.guard.covers(direct),false);
  f.state.tabs.set(2,tab(2,feed));await f.guard.articles.committed({tabId:2,frameId:0,url:feed,transitionType:'link'});
  const redirected='https://publisher.example/redirected';
  f.state.tabs.set(2,tab(2,redirected));
  await f.guard.navigation({tabId:2,frameId:0,url:redirected,transitionType:'link',transitionQualifiers:['server_redirect']});
  assert.ok(f.guard.covers(redirected)); assert.match(f.state.tabs.get(2).url,/blocked\.html/);
});

test('unrelated links from a referred article and later typed destinations stay independent',async()=>{
  const f=await setup(), articles=f.guard.articles;
  await articles.remember(article);
  f.state.tabs.set(4,{id:4,url:article,windowId:1,incognito:false});
  await articles.committed({tabId:4,frameId:0,url:article,transitionType:'link'});
  const research='https://journal.example/papers/research';
  await articles.committed({tabId:4,frameId:0,url:research,transitionType:'link'});
  assert.equal(articles.covers(research),false);
  articles.openers.add(4);
  await articles.committed({tabId:4,frameId:0,url:research,transitionType:'typed'});
  assert.equal(articles.covers(research),false);
  for(const reserved of ['https://www.google.com/search?q=paper','https://www.ablesci.com/scholar',
    'https://weread.qq.com/web/book','https://portal.example/account/settings',
    'http://192.168.0.7/report','https://user@example.org/private']) {
    assert.equal(await articles.remember(reserved),false,reserved);
  }
  const second='https://publisher.example/other-story';
  await articles.remember(second);
  f.state.tabs.set(4,{id:4,url:article,windowId:1,incognito:false});
  f.tick(24*60*60000);
  await articles.newDay();
  assert.equal(articles.covers(article),true);
  assert.equal(articles.covers(second),false);
});
