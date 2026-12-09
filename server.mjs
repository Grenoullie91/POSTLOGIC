import {prepareBilingual,readBilingual,revokeBilingual,bilingualDocument} from './lib/bilingual-publication.mjs';
import {germanLegal,germanPrivacy} from './lib/german-operator.mjs';
import {germanLearningRoute} from './lib/german-learning-views.mjs';
import {germanText} from './lib/german-copy.mjs';
import {germanBriefing} from './lib/german-today.mjs';
import {germanTopics,germanEdges} from './content/german-topics.mjs';
import {germanRepoPath,radarHomeGerman,radarWeekGerman,radarProfileGerman,radarMethodGerman} from './lib/radar/german.mjs';
import {articleDocument} from './lib/localization-sources.mjs';
import {germanArticle,germanArticlePath,germanJournal,germanStory} from './lib/localized-journal.mjs';
import {publicJournal} from './lib/journal/approval.mjs';
import {vectorCover} from './content/journal-vector-art.mjs';
import {editorialKeys} from './lib/radar/approval.mjs';
import {statSync} from 'node:fs';
import {signalEdition,signalPage,signalModeration} from './lib/signal-views.mjs';
import {claimsToWatch} from './content/claims-to-watch.mjs';
import {challengeTypes,discussionAnchor} from './lib/discussion-claims.mjs';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve,dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHmac, createPublicKey, randomBytes, timingSafeEqual, verify } from 'node:crypto';
import sharp from 'sharp';
import { articles as editorialArticles, articlePath } from './content/articles.mjs';
import { topics, edges, edition } from './content/catalog.mjs';
import {mapStoriesFor} from './lib/map-layout.mjs';
import {rotatingReader} from './lib/rotating-reader.mjs';
import { openToday } from './lib/today-store.mjs';
import { makeDaily,berlinDay } from './lib/today-data.mjs';
import { learnHome,evidencePage,weekendPage,tryPage,comparePage,stackPage,claimsPage,forecastPage,connectionPage } from './lib/learning-views.mjs';
import {comparison} from './content/comparison.mjs';
import { forecasts,guides } from './content/learning.mjs';
import { recommend,connectionFor } from './lib/learning.mjs';
import { todayPage,interestsContent } from './lib/today-views.mjs';
import { chooseBriefing,parsePreferences } from './public/today-model.mjs';
import { budgetOptions,periods } from './lib/radar/worker-editorial.mjs';
import { legalNotice, privacyNotice } from './lib/operator.mjs';
import { noticeInput,noticePage,noticeAdmin } from './lib/notices.mjs';
import { requester } from './lib/request-identity.mjs';
import { openStorage } from './lib/storage.mjs';
import { contributionValues,validateContribution,kinds,states as contributionStates,referencePattern } from './lib/contributions.mjs';
import { contributePage,contributionInbox,contributionDetail,translationAdmin,translationBatch } from './lib/contribution-views.mjs';
import { contributionCopy } from './content/contribution-copy.mjs';
import {confirmPublication,publicationConfirmation} from './lib/radar/confirmations.mjs';
import { adminFactor } from './lib/admin-factor.mjs';
import { answer, retrieve, retrievalContext, AssistantError } from './lib/retrieval.mjs';
import { learningPaths, researchRelationships } from './content/research.mjs';
import { openRadar } from './lib/radar/store.mjs';
import { inScope } from './lib/radar/classification.mjs';
import { repoName,categories } from './lib/radar/model.mjs';
import { articleAnalysis } from './lib/radar/analysis.mjs';
import { radarSites,radarImage } from './lib/radar/articles.mjs';
import * as radarView from './lib/radar/views.mjs';
import * as view from './lib/views.mjs';

const root = fileURLToPath(new URL('.',import.meta.url));
const moduleFiles = {
  ...Object.fromEntries([...radarView.radarAvatars].map(id=>[`/media/radar/${id}.webp`,[`public/media/radar/${id}.webp`,'image/webp']])),
  '/signal-client.mjs':['public/signal-client.mjs','text/javascript; charset=utf-8'],
  '/signal-model.mjs':['public/signal-model.mjs','text/javascript; charset=utf-8'],
  '/media/signal-card.png':['public/media/signal-card.png','image/png'],
  '/reading-client.mjs':['public/reading-client.mjs','text/javascript; charset=utf-8'],
  '/reading-model.mjs':['public/reading-model.mjs','text/javascript; charset=utf-8'],
  '/lab-models.mjs':['public/lab-models.mjs','text/javascript; charset=utf-8'],
  '/learning-model.mjs':['public/learning-model.mjs','text/javascript; charset=utf-8'],
  '/learning-client.mjs':['public/learning-client.mjs','text/javascript; charset=utf-8'],
  '/examples/datasette-weekend.py':['examples/datasette-weekend.py','text/plain; charset=utf-8'],
  '/examples/tokenizers-weekend.py':['examples/tokenizers-weekend.py','text/plain; charset=utf-8'],
  '/today-model.mjs':['public/today-model.mjs','text/javascript; charset=utf-8'],
  '/today-client.mjs':['public/today-client.mjs','text/javascript; charset=utf-8'],
  '/style.css':['public/style.css','text/css; charset=utf-8'],
  '/client.js':['public/client.js','text/javascript; charset=utf-8'],
  '/theme.js':['public/theme.js','text/javascript; charset=utf-8'],
  '/contribute.mjs':['public/contribute.mjs','text/javascript; charset=utf-8'],
  '/favicon.svg':['public/favicon.svg','image/svg+xml'],
  '/fonts/manrope.woff2':['node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2','font/woff2'],
  '/fonts/space.woff2':['node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2','font/woff2'],
  '/fonts/plex.woff2':['node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2','font/woff2'],
  ...Object.fromEntries(editorialArticles.flatMap(({slug})=>['hero','thumb'].map(variant=>{
    const filename='/media/editorial/'+slug+'-'+variant+'.webp';
    return [filename,['public'+filename,'image/webp']];
  })))
};
// These process-local tags are for constant-time header comparison only.
const comparisonKey = randomBytes(32);
const authorizationTag = value => createHmac('sha256',comparisonKey).update(value).digest();
const expectedAuthorization = (user,secret) => secret
  ? authorizationTag('Basic '+Buffer.from(user+':'+secret).toString('base64'))
  : null;
const authorized = (req,expected) => Boolean(expected&&
  timingSafeEqual(authorizationTag(req.headers.authorization||''),expected));
const send = (res,status,body,type='text/plain; charset=utf-8') => {
  res.writeHead(status,{'Content-Type':type});
  res.end(res.req.method==='HEAD'?undefined:body);
};
const json = (res,status,value) => send(res,status,JSON.stringify(value),'application/json; charset=utf-8');
const okId = value => /^[1-9]\d{0,14}$/.test(String(value)) ? Number(value) : 0;
const clean = (x,limit) => typeof x==='string' && x.length<=limit ? x.trim() : '';
function discussionSource(value){
  if(typeof value!=='string'||value.length>400)return null;
  try{
    const url=new URL(value.trim());
    return url.protocol==='https:'&&!url.username&&!url.password?url.href:null;
  }catch{return null;}
}
function humanText(text) {
  return !/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text) && (text.match(/https?:\/\//gi)||[]).length<=2;
}
async function requestData(req,form=false,maxSize=8192) {
  const format=form?/^application\/x-www-form-urlencoded(?:;|$)/i:/^application\/json(?:;|$)/i;
  if (!format.test(req.headers['content-type']||'')) throw new AssistantError(415,'Unsupported request format.');
  const buffers = [];
  let size=0;
  if (Number(req.headers['content-length'] || 0)>maxSize) throw new AssistantError(413,'This request is too large.');
  for await (const chunk of req.iterator({destroyOnReturn:false})) {
    size+=chunk.length;
    if (size>maxSize) {req.resume(); throw new AssistantError(413,'This request is too large.');}
    buffers.push(chunk);
  }
  try {
    const raw=Buffer.concat(buffers).toString();
    const obj=form?Object.fromEntries(new URLSearchParams(raw)):JSON.parse(raw);
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error();
    return obj;
  } catch {throw new AssistantError(400,'The request could not be read.');}
}
function sitemap(articles,extra=[]) {
  const paths=['/','/brief','/journal','/about','/research',...Object.keys(learningPaths).map(id=>'/path/'+id),...articles.map(articlePath),...extra,...Object.keys(topics).map(t=>'/topic/'+t)];
  return '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+view.origin+p+'</loc><lastmod>'+edition+'</lastmod></url>').join('')+'</urlset>';
}
function rss(linkOrigin,articles,channel={title:'POSTLOGIC',path:''}) {
  const itemPath=channel.lang==='de'?germanArticlePath:articlePath;
  const entry=a=>`<item><title>${view.esc(a.title)}</title><link>${view.esc(linkOrigin+itemPath(a))}</link><guid>${view.origin+itemPath(a)}</guid><description>${view.esc(a.summary)}</description><pubDate>${new Date(a.published).toUTCString()}</pubDate></item>`;
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${view.esc(channel.title)}</title><link>${view.esc(linkOrigin+channel.path)}</link><description>${channel.lang==='de'?'Beiträge aus dem deutschen POSTLOGIC-Journal.':'Evidence first. Then what?'}</description><language>${channel.lang??'en'}</language>${articles.map(entry).join('')}</channel></rss>`;
}
const xml = 'application/xml; charset=utf-8';
const html = 'text/html; charset=utf-8';
const openAI = new URL('/v1/responses',process.env.POSTLOGIC_AI_GATEWAY??'https://api.openai.com').href;
const defaultDb = resolve(root,'data','postlogic.sqlite');
const states = new Set(['pending','approved','hidden']);
const socialCache = new Map();
const wrap = (str,max) => {
  const rows=[''];
  for(const word of str.split(' ')) {
    const last=rows.length-1;
    if(rows[last].length && (rows[last]+' '+word).length>max) rows.push(word);
    else rows[last]=[rows[last],word].filter(Boolean).join(' ');
  }
  return rows;
};
async function social(a,insta) {
  const key=a.slug+':'+insta;
  if (!socialCache.has(key)) {
    const width=insta?1080:1200,height=insta?1350:630;
    const wave=Array.from({length:11},(_,i)=>`<ellipse cx="${width-88}" cy="${height*.68}" rx="${95+23*i}" ry="${50+15*i}" fill="none" stroke="#9272e7" stroke-opacity="${.22-i*.012}" transform="rotate(-32 ${width-88} ${height*.68})"/>`).join('');
    const title=wrap(a.title,insta?22:30).map((line,i)=>`<text x="72" y="${(insta?370:265)+i*(insta?87:74)}" font-family="DejaVu Sans" font-weight="bold" font-size="${insta?70:61}" fill="#f3eef8">${view.esc(line)}</text>`).join('');
    const uri=view.origin.replace('https://','')+articlePath(a);
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#14111e"/><rect x="35" y="35" width="${width-70}" height="${height-70}" rx="16" stroke="#5b4b73" fill="none"/>${wave}
    <circle cx="80" cy="90" r="8" fill="#bba7ff"/><text x="104" y="103" font-family="DejaVu Sans" font-weight="bold" font-size="35" letter-spacing="3" fill="#f3eef8">POSTLOGIC</text>
    ${title}<text x="72" y="${height-119}" font-family="DejaVu Sans Mono" font-size="23" fill="#c6a9ff">Evidence first. Then what?</text>
    <text x="72" y="${height-77}" font-family="DejaVu Sans Mono" font-size="22" fill="#ddd5e9">${view.esc(uri)}</text></svg>`;
    const image=sharp(Buffer.from(svg)).png().toBuffer().catch(err=>{socialCache.delete(key);throw err;});
    socialCache.set(key,image);
  }
  return socialCache.get(key);
}

export async function start(options={}) {
  const host=options.host??process.env.POSTLOGIC_HOST??'127.0.0.1';
  const port=options.port??Number(process.env.PORT??4173);
  const production=options.production??process.env.POSTLOGIC_PUBLIC==='1';
  const globalLanguage=options.globalLanguage??(process.env.POSTLOGIC_GLOBAL_LANGUAGE??'1')==='1';
  const publicRadar=options.publicRadar??process.env.POSTLOGIC_RADAR_PUBLIC==='1';
  const baseArticles=editorialArticles.filter(a=>!production||!a.status||a.status==='published');
  const password=options.previewPassword??process.env.POSTLOGIC_PREVIEW_PASSWORD??'';
  const modPassword=options.moderationPassword??process.env.POSTLOGIC_MODERATOR_PASSWORD??'';
  const broker=process.env.POSTLOGIC_MODEL_BROKER==='1';
  const key=options.openAIKey??process.env.OPENAI_API_KEY??'';
  const model=options.openAIModel??process.env.POSTLOGIC_OPENAI_MODEL??'';
  const configuredOrigin=options.externalOrigin??process.env.POSTLOGIC_ORIGIN??'';
  const heartbeatPath=process.env.POSTLOGIC_HEARTBEAT_PUBLIC_KEY;
  const heartbeatKey=options.heartbeatKey??(heartbeatPath?createPublicKey(await readFile(heartbeatPath)):null);
  const factorPath=process.env.POSTLOGIC_ADMIN_TOTP_FILE;
  const factor=adminFactor(options.adminFactorSecret??(factorPath?(await readFile(factorPath,'utf8')).trim():''));
  const loopback=['127.0.0.1','::1','localhost'].includes(host);
  if (!loopback && !production && password.length<16) throw new Error('Remote preview requires POSTLOGIC_PREVIEW_PASSWORD of at least 16 characters.');
  if (modPassword && modPassword.length<16) throw new Error('Moderator password must be at least 16 characters.');
  if (password && password===modPassword) throw new Error('Use different preview and moderator passwords.');
  const moderatorAuthorization=expectedAuthorization('moderator',modPassword);
  const previewAuthorization=expectedAuthorization('preview',password);
  const secret=options.rateSecret??process.env.POSTLOGIC_RATE_SECRET??randomBytes(24).toString('hex');
  const identity=requester(secret,options.trustedProxy??process.env.POSTLOGIC_TRUSTED_PROXY??'');
  const aiConcurrency=options.aiConcurrency??Number(process.env.POSTLOGIC_ASK_CONCURRENCY??2);
  if(!Number.isInteger(aiConcurrency)||aiConcurrency<1||aiConcurrency>8)throw new Error('POSTLOGIC_ASK_CONCURRENCY must be an integer from 1 to 8.');
  const askBudget=options.askBudget??budgetOptions(process.env);
  let liveQuestions=0;
  let liveProviderPaused=false;
  const assistantDayLimit=Math.floor(Number(process.env.POSTLOGIC_ASK_DAY_BUDGET??0.15)*1e6);
  if(!Number.isSafeInteger(assistantDayLimit)||assistantDayLimit<0)throw new Error('Invalid assistant daily budget.');
  const dailyLimit = options.dailyLimit??Number(process.env.POSTLOGIC_DAILY_ASK_LIMIT??40);
  if (!Number.isInteger(dailyLimit)||dailyLimit<1||dailyLimit>250) throw new Error('POSTLOGIC_DAILY_ASK_LIMIT must be an integer from 1 to 250.');
  const dbPath=options.dbPath??process.env.POSTLOGIC_DB_PATH??defaultDb;
  const storage=openStorage(dbPath);
  const confirmationDir=dbPath===':memory:'?null:resolve(dirname(dbPath),'editorial-confirmations');
  const pairDir=options.pairDir??(confirmationDir?resolve(confirmationDir,'translations'):null);
  const radarPath=options.radarPath??process.env.POSTLOGIC_RADAR_DB_PATH??(dbPath===':memory:'?':memory:':resolve(dirname(dbPath),'repo-radar.sqlite'));
  const readOnly=options.readOnlyEditorial??process.env.POSTLOGIC_EDITORIAL_READ_ONLY==='1';
  const radarOptions={keys:options.radarKeys,controlPath:options.controlPath??process.env.POSTLOGIC_CONTROL_PATH,controlReadOnly:broker,readOnly};
  if(readOnly&&!radarOptions.controlPath)throw new Error('Separate editorial controls required');
  const radar=readOnly?rotatingReader(radarPath,path=>openRadar(path,radarOptions)):openRadar(radarPath,radarOptions);
  const todayPath=options.todayPath??process.env.POSTLOGIC_TODAY_DB_PATH??(dbPath===':memory:'?':memory:':resolve(dirname(dbPath),'today.sqlite'));
  const today=(()=>{try{return readOnly?rotatingReader(todayPath,path=>openToday(path,{readOnly:true})):openToday(todayPath);}catch(error){
    console.error('Persistent briefing storage unavailable:',error.code??error.name);
    return openToday(':memory:');
  }})();
  const radarConfig=JSON.parse(await readFile(process.env.POSTLOGIC_RADAR_CONFIG??new URL('./content/radar-config.json',import.meta.url),'utf8'));
  const journalDir=options.journalDir??process.env.POSTLOGIC_JOURNAL_PUBLIC_DIR;
  const journalKeys=journalDir?(options.journalKeys??editorialKeys()):null;
  let journalStamp='',journalPosts=[];
  let cachedLibrary={edition:'',articles:baseArticles};
  const attachLibrary=()=> {
    const accepts=article=>!article.bilingual||Boolean(readBilingual(pairDir,article)?.content===article.bilingual&&
      storage.localization.publicationAction(articleDocument(article,'public'))!=='withdraw');
    const radarPosts=radarSites(radar,accepts);
    if(journalDir){
      const stat=statSync(journalDir,{throwIfNoEntry:false,bigint:true});
      const stamp=stat?String(stat.mtimeNs):'missing';
      if(stamp!==journalStamp){journalPosts=publicJournal(journalDir,journalKeys);journalStamp=stamp;}
    }
    const pairedJournal=journalPosts.every(accepts)?journalPosts:publicJournal(journalDir,journalKeys,undefined,accepts);
    const edition=[...radarPosts,...pairedJournal].map(a=>a.hash).join(':');
    if(edition!==cachedLibrary.edition)cachedLibrary={edition,articles:[...radarPosts,...pairedJournal,...baseArticles.filter(a=>!pairedJournal.some(b=>a.slug===b.slug))]};
    return cachedLibrary.articles;
  };
  if(!readOnly&&options.bootstrapToday!==false){
    for(const scope of ['preview','radar']){
      if(today.latest(scope))continue;
      try{today.record(scope,makeDaily({scope,articles:attachLibrary(),radar}));}
      catch(error){console.error('Briefing initialization failed:',error.code??error.name);}
    }
  }
  const graphProjects=()=> (radar.latest()?.picks??[]).slice(0,2).flatMap(entry=>{
    const repo=radar.repository(entry.id);
    return inScope(repo)?[{id:repo.id,name:repo.name,description:repo.description,topic:categories[repo.category][1]}]:[];
  });
  let localOrigin;
  async function handle(req,res) {
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
    res.setHeader('Cache-Control',production?'no-cache':'private, no-store');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");

    const pageOrigin=configuredOrigin||localOrigin;
    if(req.headers.host!==new URL(pageOrigin).host) return send(res,421,'This host is outside the configured POSTLOGIC address.');
    if (!req.url.startsWith('/') || req.url.startsWith('//')) return send(res,400,'Invalid request target.');
    const url=new URL(req.url,pageOrigin);
    const path=url.pathname;
    if(path==='/api/operations/heartbeat'&&heartbeatKey){
      res.setHeader('Cache-Control','private, no-store');
      if(req.method!=='POST')return send(res,404,'Not found.');
      const {stamp,proof}=await requestData(req);
      if(!Number.isSafeInteger(stamp)||Math.abs(stamp-Math.floor(Date.now()/1000))>90||
        typeof proof!=='string'||!/^[a-zA-Z0-9_-]{86}$/.test(proof)||
        !verify(null,Buffer.from('postlogic-external-monitor:v1:'+stamp),heartbeatKey,Buffer.from(proof,'base64url')))
        return send(res,403,'Unverified monitor signal.');
      storage.externalHeartbeat(stamp);
      return send(res,204,'');
    }
    const isRadarAdmin=path==='/radar/admin'||path==='/api/radar/admin';
    const factorRoute=path==='/moderation/factor';
    const contributionAdmin=path==='/moderation/contributions'||path.startsWith('/moderation/contributions/');
    const contributionForm=path==='/contribute'||path==='/de/contribute';
    const translationConsole=path==='/moderation/translations';
    const isMod=['/moderation/factor','/moderation','/moderation/signal-check','/api/moderation','/moderation/notices','/api/notices/admin'].includes(path)||isRadarAdmin||contributionAdmin||translationConsole;
    if(isMod||contributionForm||path==='/api/notices'||path==='/api/ask'||path==='/api/radar/ask')res.setHeader('Cache-Control','private, no-store');
    const mod=authorized(req,moderatorAuthorization);
    const fp=identity.fingerprint(req);
    const articles=attachLibrary();
    const articleBySlug=Object.fromEntries(articles.map(a=>[a.slug,a]));
    let germanArticles;
    const getGermanArticles=()=>germanArticles??=articles.map(a=>germanArticle(a,storage.localization,pairDir)).filter(Boolean);
    const isCompleteLibrary=()=>globalLanguage&&production&&articles.length>0&&getGermanArticles().length===articles.length;
    const sharedAsset=path==='/style.css'||path==='/client.js'||path==='/theme.js'||path==='/today-model.mjs'||path==='/today-client.mjs'||path==='/favicon.svg'||path.startsWith('/fonts/')||(path.startsWith('/media/radar/')&&Object.hasOwn(moduleFiles,path));
    const radarAsset=path.match(/^\/(?:article|social|media\/editorial)\/(radar-[a-z0-9-]+?)(?:-instagram\.png|\.png|-hero\.webp|-thumb\.webp)?$/)?.[1];
    const radarApi=path==='/api/radar/ask';
    const radarToday=/^(?:\/de)?\/radar\/(?:today|interests|data\/(?:today|visit))$/.test(path);
    const radarDiscussion=path==='/api/radar/comments'||path==='/api/radar/reports';
    const radarPage=path==='/radar'||path.startsWith('/radar/')&&!isRadarAdmin;
    const publicRoute=publicRadar&&(path==='/legal'||path==='/privacy'||path==='/report'||path==='/api/notices'||contributionForm||path==='/contribute.mjs'||sharedAsset||radarPage||radarApi||radarDiscussion||Boolean(articleBySlug[radarAsset]?.radar));
    if((!production&&!publicRoute)||isMod) res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');
    if (path==='/robots.txt' && ['GET','HEAD'].includes(req.method)) {
      const robots=production?'User-agent: *\nDisallow: /api/\nDisallow: /moderation\nDisallow: /radar/admin\nSitemap: '+view.origin+'/sitemap.xml\n':
        publicRadar?'User-agent: *\nDisallow: /\nAllow: /radar\nAllow: /legal\nAllow: /privacy\nDisallow: /radar/admin\nAllow: /article/radar-\nAllow: /social/radar-\nAllow: /media/editorial/radar-\nAllow: /style.css\nAllow: /client.js\nAllow: /theme.js\nAllow: /fonts/\nSitemap: '+view.origin+'/radar/sitemap.xml\n':'User-agent: *\nDisallow: /\n';
      return send(res,200,robots);
    }
    const previewAccess=production||!password||authorized(req,previewAuthorization)||(isMod&&mod);
    if (!previewAccess&&!publicRoute) {
      if (!storage.allow('auth',fp,60,20)) return send(res,429,'Please try again later.');
      res.setHeader('WWW-Authenticate','Basic realm="POSTLOGIC preview", charset="UTF-8"');
      return send(res,401,'POSTLOGIC private preview.');
    }
    if (isMod && !mod) {
      if (!modPassword) return send(res,503,'Moderation is not configured.');
      if (!storage.allow('auth',fp,60,20)) return send(res,429,'Please try again later.');
      res.setHeader('WWW-Authenticate','Basic realm="POSTLOGIC moderator", charset="UTF-8"');
      return send(res,401,'Moderator credentials required.');
    }
    if(isMod&&factor){
      const verified=factor.authenticated(req.headers.cookie);
      if(factorRoute&&['GET','HEAD'].includes(req.method)){
        const controls=verified?'<button name="action" value="logout">Sign out of second factor</button>':
          '<label>Authenticator code <input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label> <button>Verify</button>';
        return send(res,200,'<!doctype html><html lang="en"><meta charset="utf-8"><title>POSTLOGIC administrator verification</title><link rel="stylesheet" href="/style.css"><main class="inner standard"><h1>Administrator verification</h1><form method="post" action="/moderation/factor">'+controls+'</form><p><a href="/radar/admin">Radar administration</a> · <a href="/moderation">Moderation</a></p></main></html>','text/html; charset=utf-8');
      }
      if(factorRoute&&req.method==='POST'){
        if(req.headers.origin!==pageOrigin)return send(res,403,'This action requires the POSTLOGIC origin.');
        const body=await requestData(req,true);
        if(verified&&body.action==='logout'){
          res.setHeader('Set-Cookie',factor.logout());
          res.writeHead(303,{Location:'/moderation/factor'});
          return res.end();
        }
        if(!storage.allow('factor',fp,300,5)||!storage.allow('factor','site',300,20))return send(res,429,'Please try again later.');
        const session=factor.verify(body.code,storage.consumeFactor);
        if(!session)return send(res,403,'Invalid or previously used authenticator code.');
        res.setHeader('Set-Cookie',session);
        res.writeHead(303,{Location:'/moderation/factor'});
        return res.end();
      }
      if(!verified){
        if(!path.startsWith('/api/')&&['GET','HEAD'].includes(req.method)){
          res.writeHead(303,{Location:'/moderation/factor'});
          return res.end();
        }
        return json(res,403,{error:'Administrator second factor required.'});
      }
    }
    if(contributionForm||contributionAdmin||translationConsole){
      const lang=path.startsWith('/de/')?'de':'en';
      const c=contributionCopy[lang];
      const page=(title,content,status=200,languageQuery='')=>send(res,status,view.layout({
        title,description:contributionForm?c.invite:'',path,content,lang,preview:isMod||!production,
        contribution:contributionForm,globalLanguage:contributionForm&&isCompleteLibrary(),languageQuery,radarOnly:publicRoute&&!previewAccess,
      }),html);
      if(!['GET','HEAD','POST'].includes(req.method))return send(res,405,'Method not allowed.');
      const posted=req.method==='POST';
      if(posted&&req.headers.origin!==pageOrigin)return send(res,403,'POSTLOGIC origin required.');
      if(translationConsole){
        const publicSource=id=>{
          const article=id.startsWith('article:')?articleBySlug[id.slice(8)]:null;
          return article&&(!article.status||article.status==='published')?articleDocument(article,'public'):null;
        };
        if(url.searchParams.get('batch')==='1'){
          if(!posted)return page('Review a translation batch',translationBatch());
          const body=await requestData(req,true,480_000),at=new Date().toISOString();
          let items=null;
          try{items=JSON.parse(body.payload);}catch{}
          if(body.action==='review-batch'&&storage.localization.reviewArticleBatch(items,at)){
            const releases=items.map(({id,revision})=>({id,revision,digest:storage.localization.detail(id).reviewDigest}));
            return page('Translation batch reviewed',translationBatch(releases));
          }
          if(body.action==='publish-batch'&&storage.localization.publishArticleBatch(items,publicSource,at)){
            return page('Translation batch published',translationBatch([]));
          }
          return page('Review a translation batch',translationBatch(null,true),422);
        }

        const id=url.searchParams.get('id')??'',entry=id?storage.localization.detail(id):null;
        if(id&&!entry)return send(res,404,'Translation record not found.');
        const pairedArticle=id.startsWith('article:')?articleBySlug[id.slice(8)]:null;
        const publishedPair=pairedArticle?.bilingual?bilingualDocument(pairedArticle):null;

        if(posted){
          if(!entry)return send(res,404,'Translation record not found.');
          const body=await requestData(req,true,320_000),at=new Date().toISOString();
          const values=Object.fromEntries(Object.keys(entry.strings).map(k=>[k,body['field:'+k]]));
          let saved=false;
          if(body.action==='retry')saved=storage.localization.retry(id,at);
          if(body.revision===entry.revision){
            if(body.action==='draft')saved=storage.localization.saveEditorialDraft(id,entry.revision,values,at);
            if(body.action==='review'){
              saved=storage.localization.review(id,entry.revision,values,at);
              if(saved&&entry.id.startsWith('pair:'))saved=prepareBilingual(pairDir,entry,values);
            }
            if(body.action==='prepare-pair'&&entry.id.startsWith('pair:')&&entry.status==='ready'&&body.digest===entry.reviewDigest)
              saved=prepareBilingual(pairDir,entry,entry.translation);
            if(body.action==='publish')saved=storage.localization.publish(publicSource(id),entry.revision,body.digest,at);
            if(body.action==='withdraw-pair'&&publishedPair){
              // Remove eligibility for both editions, so the public library can keep the earlier signed pair.
              saved=revokeBilingual(pairDir,publishedPair.id);
            }
            if(body.action==='withdraw')saved=storage.localization.withdraw(publicSource(id),entry.revision,at);
          }
          if(!saved)return page('Translation review',translationAdmin([],entry,{error:true}),422);
          res.writeHead(303,{Location:path+'?id='+encodeURIComponent(id)});return res.end();
        }
        const filters={status:url.searchParams.get('status')??'',page:Math.max(0,Math.min(200,Math.floor(Number(url.searchParams.get('page'))||0)))};
        return page('Translation review',translationAdmin(entry?[]:storage.localization.list(),entry,{...filters,publishedPair:Boolean(publishedPair)}));
      }
      if(contributionForm){
        const show=(values,result,status)=>page(c.title,contributePage(lang,values,result),status,'?kind='+encodeURIComponent(values.kind));
        if(!posted)return show(contributionValues({kind:url.searchParams.get('kind'),language:lang,sourceLanguage:lang}));
        const body=await requestData(req,true,163_840);
        const validation=validateContribution(body);
        if(validation.error)return show(validation.values,validation,422);
        let saved;
        try{saved=storage.contributions.add(validation.values,
          ()=>storage.allow('contribution',fp,3600,6)&&storage.allow('contribution-total','site',3600,60));}
        catch(error){
          console.error('Contribution storage unavailable:',error.code??error.name);
          return show(validation.values,{error:'storage'},503);
        }
        if(saved.conflict)return show(contributionValues({...body,token:''}),{error:'conflict'},409);
        if(saved.limited){res.setHeader('Retry-After','3600');return show(validation.values,{error:'limit'},429);}
        return show(validation.values,{ref:saved.ref},saved.created?201:200);
      }
      if(path==='/moderation/contributions'&&!posted){
        const kind=url.searchParams.get('kind'),status=url.searchParams.get('status');
        const filters={kind:kinds.includes(kind)?kind:'',status:contributionStates.includes(status)?status:'',
          archived:url.searchParams.get('archive')==='1',offset:Math.floor(Math.max(0,Math.min(100_000,Number(url.searchParams.get('offset'))||0))/50)*50};
        return page('Contributions',contributionInbox(storage.contributions.list(filters),filters));
      }
      const ref=path.split('/')[3];
      const entry=path.split('/').length===4&&referencePattern.test(ref)?storage.contributions.get(ref):null;
      if(!entry)return send(res,404,'Submission not found.');
      if(posted){
        const body=await requestData(req,true,163_840);
        if(!storage.contributions.decide(ref,body))return page('Contribution',contributionDetail(entry,true),422);
        res.writeHead(303,{Location:path});
        return res.end();
      }
      return page('Contribution',contributionDetail(entry));
    }
    if (req.method==='POST') {
      if (req.headers.origin!==pageOrigin) return json(res,403,{error:'This action must come from POSTLOGIC.'});
      const body=await requestData(req);
      if(path==='/api/notices'){
        const de=body.lang==='de',t=(en,text)=>de?text:en;
        if(!storage.allow('notices',fp,3600,5)||!storage.allow('notice-total','site',3600,60))
          return json(res,429,{error:t('Report limit reached. Use the operator email in the legal notice.','Das Meldelimit ist erreicht. Nutze die E-Mail-Adresse im Impressum.')});
        const notice=noticeInput(body,pageOrigin);
        if(!notice)return json(res,422,{error:t('Provide a POSTLOGIC URL, the relevant passage and a specific reason. Check the name, email and good-faith requirements for the report type.','Gib eine POSTLOGIC-Adresse, die betroffene Passage und einen konkreten Grund an. Prüfe, welche Kontaktangaben und Erklärungen diese Meldung erfordert.')});
        const id=storage.notices.add(notice);
        return json(res,201,{id,message:t('Report received. Your reference is ','Meldung erhalten. Deine Referenz lautet ')+id+'.'});
      }
      if(path==='/api/notices/admin'){
        if(!storage.notices.decide(body))return json(res,422,{error:'Provide a valid report reference, status and reason.'});
        return json(res,200,{message:'Decision recorded.'});
      }
      if (path==='/api/comments'||path==='/api/radar/comments') {
        const t=(en,de)=>body.lang==='de'?de:en;
        if (!storage.allow('comment',fp,600,6)) return json(res,429,{error:t("Please wait before posting another comment.","Warte bitte, bevor du erneut kommentierst.")});
        const article=clean(body.article,80),name=clean(body.name,60),text=clean(body.text,2400);
        const parent=body.parent?okId(body.parent):null;
        const kind=body.kind||null;
        const source=body.sourceUrl?discussionSource(body.sourceUrl):null;
        if(kind&&!['question','experience','source','correction'].includes(kind)||body.sourceUrl&&!source||kind==='source'&&!source)
          return json(res,422,{error:t("Choose a valid contribution type and provide a public HTTPS link for a source.","Wähle eine gültige Beitragsart und gib für eine Quelle einen öffentlichen HTTPS-Link an.")});
        if(!Object.hasOwn(articleBySlug,article)||radarDiscussion&&!articleBySlug[article]?.radar||name.length<2||text.length<10||body.website||(body.parent&&!parent)||!humanText(name+'\n'+text))
          return json(res,422,{error:t("Enter a display name and a plain-text comment. Up to two links are allowed.","Gib einen Anzeigenamen und einen Kommentar als Klartext ein. Bis zu zwei Links sind erlaubt.")});
        const category=body.challenge??'';
        const anchor=body.anchor?discussionAnchor(articleBySlug[article],body.anchor):null;
        if(category&&(!Object.hasOwn(challengeTypes,category)||!anchor||parent||kind||category==='source'&&!source)||body.anchor&&!category)
          return json(res,422,{error:t("Choose a current passage and an evidence contribution type. A source contribution needs a public HTTPS link.","Wähle eine aktuelle Passage und eine Art des Evidenzbeitrags. Ein Quellenbeitrag braucht einen öffentlichen HTTPS-Link.")});
        const id=storage.comment({article,parent,name,text,kind,source,claim:anchor?{...anchor,category}:null});
        if (!id) return json(res,422,{error:t("That comment cannot receive a reply.","Auf diesen Kommentar kann nicht geantwortet werden.")});
        return json(res,201,{id,message:t("Your comment is awaiting moderation.","Dein Kommentar wartet auf Moderation.")});
      }
      if(path==='/api/reports'||path==='/api/radar/reports') {
        const t=(en,de)=>body.lang==='de'?de:en;
        if (!storage.allow('report',fp,600,8)) return json(res,429,{error:t("Please wait before sending another report.","Warte bitte vor einer weiteren Meldung.")});
        if (radarDiscussion&&!articleBySlug[storage.commentArticle(okId(body.id))]?.radar || !storage.report(okId(body.id),fp)) return json(res,404,{error:t("That comment is no longer available.","Dieser Kommentar ist nicht mehr verfügbar.")});
        return json(res,200,{message:t("Report sent for review.","Meldung zur Prüfung übermittelt.")});
      }
      if(path==='/api/radar/admin') {
        if(body.action==='confirm-publication'){
          const draft=typeof body.article==='string'&&typeof body.hash==='string'?radar.article(body.article,body.hash):null;
          if(!confirmationDir||!radar.confirmable(draft))
            return json(res,409,{error:'This version is not eligible. The latest revision needs a signed review and a publication slot.'});
          const confirmedAt=confirmPublication(confirmationDir,draft.hash);
          if(!confirmedAt)return json(res,503,{error:'The confirmation could not be saved.'});
          return json(res,200,{confirmedAt,message:'Editorial confirmation recorded. The regular publisher will use the displayed slot and apply all publication checks.'});
        }
        if(broker)return json(res,403,{error:'Operational controls are available through the protected host tool.'});
        if(['pause-assistant','resume-assistant'].includes(body.action)){
          radar.pauseAssistant(body.action==='pause-assistant');
          return json(res,200,{message:radar.assistantPaused()?'Live AI answers paused.':'Live AI answers enabled.'});
        }
        if(!['pause','resume'].includes(body.action)) return json(res,422,{error:'Choose a publication control.'});
        radar.pause(body.action==='pause');
        return json(res,200,{message:radar.paused()?'Repo Radar publication paused.':'Repo Radar publication resumed.'});
      }
      if(path==='/api/moderation'||path==='/moderation') {
        if (!states.has(body.status)||!storage.moderate(okId(body.id),body.status,clean(body.reason,600))) return json(res,422,{error:'Choose a valid comment and status and record a reason for evidence decisions.'});
        return json(res,200,{message:'Moderation status saved.'});
      }
      if(path==='/api/ask'||radarApi) {
        const lang=body.lang==='de'&&production&&!radarApi?'de':'en';
        const library=lang==='de'?getGermanArticles():radarApi?articles.filter(a=>a.radar):articles;
        const question=clean(body.question,600), article=library.some(a=>a.slug===body.article)?body.article:'';
        const context=body.contextAction?retrievalContext(library,{article,action:body.contextAction,section:body.section,compare:body.compare,lang}):null;
        if(body.contextAction&&!context)return json(res,422,{error:lang==='de'?'Die veröffentlichte deutsche Passage ist nicht mehr verfügbar.':'This published article context is no longer available.'});
        if(question.length<4) return json(res,422,{error:lang==='de'?'Die Frage muss 4 bis 600 Zeichen lang sein.':'Enter a question between 4 and 600 characters.'});
        if (!storage.allow('ask',fp,600,8)) return json(res,429,{error:lang==='de'?'Das Fragenlimit ist erreicht. Bitte versuche es später erneut.':'You have reached the question limit. Try again later.'});
        let release=null;
        let reserveId=0;
        try {
          return json(res,200,await answer({question,article,key,broker,model,endpoint:options.openAIEndpoint??openAI,articles:library,projects:lang==='de'?[]:radar.repositories().filter(inScope),radarOnly:radarApi,context,lang,
            beforeRequest:()=>{
              if(liveProviderPaused||radar.assistantPaused())throw new AssistantError(503,'The live assistant is paused. Suggested reading is still available.');
              if(liveQuestions>=aiConcurrency)throw new AssistantError(429,'The assistant is busy. Try again shortly.');
              if (!storage.allow('provider-minute','site',60,Math.max(3,aiConcurrency*2))||!storage.allow('provider','site',86400,dailyLimit))
                throw new AssistantError(429,'The assistant request limit has been reached.');
              if(!broker&&(!options.openAIEndpoint||options.askBudget)){
                const {weekLimit,monthLimit,inputRate,outputRate}=askBudget;
                if(!weekLimit||!monthLimit||!inputRate||!outputRate)throw new AssistantError(503,'The assistant’s spending limits are not configured.');
                const at=new Date().toISOString();
                reserveId=radar.reserve({at,...periods(at),weekLimit,monthLimit,article:'assistant',articleLimit:monthLimit,
                  model,operation:'assistant',dayLimit:assistantDayLimit,cost:Math.ceil(16384*inputRate+500*outputRate)});
                if(!reserveId)throw new AssistantError(429,'The assistant’s spending limit has been reached.');
              }
              liveQuestions++;
              release=()=>{liveQuestions--;};
            },
            afterRequest:usage=>{
              if(reserveId&&Number.isSafeInteger(usage?.input_tokens)&&usage.input_tokens>=0&&Number.isSafeInteger(usage?.output_tokens)&&usage.output_tokens>=0){
                const charge=Math.ceil(usage.input_tokens*askBudget.inputRate+usage.output_tokens*askBudget.outputRate);
                radar.record(reserveId,charge,usage.input_tokens,usage.output_tokens);
                if(usage.input_tokens>16384||usage.output_tokens>500)liveProviderPaused=true;
              }
            }
          }));
        }catch(error) {
          if (!(error instanceof AssistantError)) throw error;
          return json(res,error.status,{
            error:lang==='de'?'Die Live-Antwort ist derzeit nicht verfügbar. Unten findest du passende Lesehinweise.':error.message,
            citations:retrieve(question,article,library,lang==='de'?[]:radar.repositories().filter(inScope),radarApi||lang==='de',context),mode:'reading',
          });
        }finally{release?.();}
      }
      return json(res,404,{error:'This action does not exist.'});
    }
    if (!['GET','HEAD'].includes(req.method)) return send(res,405,'Method not allowed.');
    if(['/journal','/radar','/de/journal','/de/radar'].includes(path)&&url.searchParams.has('q')&&!storage.allow('search',fp,60,90)) {
      res.setHeader('Retry-After','60');
      return send(res,429,'Too many searches. Please try again in a minute.');
    }
    const scope=radarToday?'radar':'preview';
    const eligibleItem=item=>{
      if(item.entity.startsWith('article:')){
        const doc=articleBySlug[item.entity.slice(8)];
        return Boolean(doc&&(!doc.status||doc.status==='published')&&(scope==='preview'||doc.radar));
      }
      if(item.entity.startsWith('repo:')) return inScope(radar.repository(Number(item.entity.slice(5))));
      return scope==='preview';
    };
    const dailyEdition=()=>{
      const record=today.latest(scope);
      return record?{...record,items:record.items.filter(eligibleItem)}:null;
    };
    const germanDaily=production&&path.startsWith('/de/');
    const dailyPath=germanDaily?path.slice(3):path;
    const dailyTranslator=()=>germanBriefing(getGermanArticles(),radar);
    const visitApi=dailyPath==='/api/today/visit'||dailyPath==='/radar/data/visit';
    if(visitApi)return json(res,200,{scope,cursor:today.events(scope,{max:0}).cursor});
    if(dailyPath==='/api/today'||dailyPath==='/radar/data/today'){
      const local=germanDaily?dailyTranslator():null;
      const limit=value=>/^\d{1,15}$/.test(value??'')?Number(value):0;
      const older=limit(url.searchParams.get('before'));
      const {cursor,rows}=today.events(scope,{after:limit(url.searchParams.get('after')),before:older||Number.MAX_SAFE_INTEGER});
      const extra=rows.length>80;
      const batch=rows.slice(0,80);
      const events=batch.filter(eligibleItem).map(item=>local?local.item(item):item).filter(Boolean);
      if(older)return json(res,200,{scope,cursor,events,before:extra?batch.at(-1).seq:null});
      const projectInterests=radar.repositories().filter(r=>!r.archived&&inScope(r)).map(r=>({id:'repo:'+r.id,name:r.name,href:local?germanRepoPath(r):radarView.repoPath(r)}));
      const themeInterests=Object.entries(topics).map(([id,t])=>({id:'topic:'+id,name:local?germanTopics[id].name:t.name,href:(local?'/de':'')+(scope==='radar'?'/radar?category='+ (Object.keys(categories).find(c=>categories[c][1]===id)??'')+'#tracked':'/topic/'+id)}));
      return json(res,200,{scope,cursor,events,before:extra?batch.at(-1).seq:null,currentDay:berlinDay(new Date()),edition:local?local.edition(dailyEdition()):dailyEdition(),interests:[...themeInterests,...projectInterests,...(scope==='preview'?[...forecasts.map(f=>({id:'forecast:'+f.id,name:local?germanText(f.title):f.title,href:(local?'/de':'')+'/forecasts#'+f.id})),...claimsToWatch.map(c=>({id:'forecast:'+c.id,name:local?germanText(c.title):c.title,href:(local?'/de':'')+'/claims#'+c.id}))]:[])]});
    }
    const vectorSlug=path.match(/^\/media\/editorial\/vector\/([a-z0-9-]+)\.svg$/)?.[1];
    if(vectorSlug&&vectorCover(articleBySlug[vectorSlug])){
      return send(res,200,await readFile(resolve(root,'public/media/editorial/vector',vectorSlug+'.svg')),'image/svg+xml');
    }
    const mediaSlug=path.match(/^\/media\/editorial\/([a-z0-9-]+)-(?:hero|thumb)\.webp$/)?.[1];
    if (Object.hasOwn(moduleFiles,path) && (!mediaSlug||Object.hasOwn(articleBySlug,mediaSlug))) {
      const [file,type]=moduleFiles[path];
      return send(res,200,await readFile(resolve(root,file)),type);
    }
    if(mediaSlug&&articleBySlug[mediaSlug]?.radar) return send(res,200,await radarImage(articleBySlug[mediaSlug],path.endsWith('-thumb.webp')),'image/webp');
    if(path==='/radar/sitemap.xml') {
      const publicPaths=['/radar','/radar/today','/radar/methodology',...radar.editions().map(e=>'/radar/week/'+e.week),...radar.repositories().filter(inScope).map(radarView.repoPath),...articles.filter(a=>a.radar).map(articlePath)];
      return send(res,200,'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+publicPaths.map(p=>'<url><loc>'+view.origin+view.esc(p)+'</loc></url>').join('')+'</urlset>',xml);
    }
    const germanTopic=path.match(/^\/de\/topic\/([a-z-]+)(\/feed\.xml)?$/);
    const germanWeek=path.match(/^\/de\/radar\/week\/(\d{4}-W(?:0[1-9]|[1-4]\d|5[0-3]))$/);
    const germanRadarPath=path.startsWith('/de/radar/repos/');
    const germanPage=(title,description,content,en)=>send(res,200,view.layout({
      title,description,content,path,lang:'de',preview:false,assistantConfigured:Boolean((key||broker)&&model),
      languagePair:{en,de:path},languageQuery:url.search,globalLanguage:isCompleteLibrary(),germanJournal:articles.some(a=>germanArticle(a,storage.localization,pairDir)),
    }),html);
    const noticeTarget=()=>{
      const target=url.searchParams.get('page');
      return target?.startsWith('/')&&!target.startsWith('//')&&!target.includes('\\')?new URL(target,pageOrigin).href:pageOrigin+'/';
    };
    if(germanDaily){
      if(dailyPath==='/legal')return germanPage('Impressum','Angaben zum Betreiber und zur Redaktion.',germanLegal(),dailyPath);
      if(dailyPath==='/privacy')return germanPage('Datenschutz','So verarbeitet POSTLOGIC Besucherdaten.',germanPrivacy(),dailyPath);
      if(dailyPath==='/report')return germanPage('Inhalte melden','Melde der Redaktion eine Korrektur oder einen anderen Hinweis.',noticePage(noticeTarget(),'de'),dailyPath);
      const learningPage=/^\/(?:brief|research(?:\/compare)?|learn|evidence|weekend(?:\/[^/]+)?|try|stack|claims|forecasts|connection|path\/[^/]+)$/.test(dailyPath);
      const road=learningPage?germanLearningRoute(dailyPath,url,getGermanArticles(),berlinDay(new Date()),
        dailyPath==='/research'?radar.repositories().filter(inScope):[]):null;
      if(road)return germanPage(road.title,road.description,road.body,dailyPath);
      if(dailyPath==='/today'||dailyPath==='/radar/today'){
        const library=getGermanArticles();
        const record=germanBriefing(library,radar).edition(dailyEdition());
        const day=berlinDay(new Date());
        return germanPage('Dein Lesebriefing','Eine tägliche Auswahl aus der POSTLOGIC-Bibliothek.',
          todayPage(record,chooseBriefing(record?.items??[],parsePreferences(null),day),scope,day,library,{
            topic:url.searchParams.get('event-topic')??'',type:url.searchParams.get('event-type')??'',
          },'de'),dailyPath);
      }
      if(dailyPath==='/radar/interests')return germanPage('Deine Interessen','Lokale Einstellungen für Themen und Projekte.',
        '<div class="inner standard page-narrow"><h1>Deine Leseliste</h1>'+interestsContent('radar','de')+'</div>',dailyPath);
    }
    if(production&&path==='/de'){
      res.setHeader('Location','/de/'+url.search+url.hash);return send(res,308,'Weiterleitung');
    }
    const mapRepositories=()=>radar.repositories().filter(inScope).map(repo=>({...repo,topic:categories[repo.category][1]}))
      .sort((a,b)=>a.name.localeCompare(b.name,'en'));
    if(production&&path==='/de/')return germanPage('POSTLOGIC','Unabhängiges Magazin für Rechner, Software und ihre Zusammenhänge.',
      view.homeGerman(getGermanArticles(),graphProjects(),mapRepositories()),'/');
    if(production&&path==='/de/api/map'){
      const published=getGermanArticles();
      return json(res,200,{topics:germanTopics,edges:germanEdges,mapStories:mapStoriesFor(published),
        repositories:graphProjects().map(({id,name,topic})=>({id,name,topic})),
        articles:published.map(({slug,title,tags,summary})=>({slug,title,tags,summary}))});
    }
    if(production&&germanTopic&&Object.hasOwn(germanTopics,germanTopic[1])){
      const topic=germanTopic[1],published=getGermanArticles(),copy=germanTopics[topic];
      if(germanTopic[2])return send(res,200,rss(view.origin,published.filter(a=>a.tags.includes(topic)),{
        title:'POSTLOGIC · '+copy.name,path:'/de/topic/'+topic,lang:'de',
      }),'application/rss+xml; charset=utf-8');
      return germanPage(copy.name,copy.description,view.topicGerman(topic,published),'/topic/'+topic);
    }
    if(production&&path==='/de/radar')return germanPage('Repo Radar','Öffentliche GitHub-Projekte und ihre Belege.',radarHomeGerman(radar,getGermanArticles(),{
      query:url.searchParams.get('q')?.slice(0,100)??'',category:url.searchParams.get('category')??'',page:Number(url.searchParams.get('page'))||1,
    }),'/radar');
    if(production&&path==='/de/radar/methodology')return germanPage('Methodik von Repo Radar','So bewerten wir öffentlich einsehbare Projektdaten und Quellbelege.',radarMethodGerman(),'/radar/methodology');
    if(production&&path==='/de/radar/feed.xml')return send(res,200,rss(view.origin,getGermanArticles().filter(a=>a.radar),{
      title:'POSTLOGIC · Repo Radar',path:'/de/radar',lang:'de',
    }),'application/rss+xml; charset=utf-8');
    if(production&&germanWeek){
      const edition=radar.edition(germanWeek[1],Number(url.searchParams.get('revision'))||undefined);
      if(edition)return germanPage('Repo Radar · '+edition.week,'Archivierte Beobachtungsausgabe.',radarWeekGerman(edition,radar,getGermanArticles()),'/radar/week/'+edition.week);
    }
    if(production&&germanRadarPath){
      let name;
      try{name=decodeURIComponent(path.slice('/de/radar/repos/'.length));}catch{name='';}
      if(repoName.test(name)){
        const profile=radar.profile(name);
        if(profile){
          const canonical=germanRepoPath(profile.repo);
          if(path!==canonical){res.setHeader('Location',canonical+url.search);return send(res,301,'Repository-Adresse aktualisiert.');}
          return germanPage(profile.repo.name,'Profil und erfasste Belege zu '+profile.repo.name+'.',radarProfileGerman(profile,radar,getGermanArticles()),radarView.repoPath(profile.repo));
        }
      }
    }
    const topicFeed=path.match(/^\/topic\/([a-z-]+)\/feed\.xml$/)?.[1];
    if(topicFeed&&Object.hasOwn(topics,topicFeed)){
      const stories=articles.filter(a=>a.tags.includes(topicFeed));
      return send(res,200,rss(production?view.origin:pageOrigin,stories,{title:'POSTLOGIC · '+topics[topicFeed].name,path:'/topic/'+topicFeed}),'application/rss+xml; charset=utf-8');
    }
    if(path==='/radar/feed.xml') return send(res,200,rss(production?view.origin:pageOrigin,articles.filter(a=>a.radar)),'application/rss+xml; charset=utf-8');
    const germanRequest=path.match(/^\/de\/article\/([a-z0-9-]+)$/);
    if(production&&['GET','HEAD'].includes(req.method)&&(germanRequest||['/de/journal','/de/rss.xml'].includes(path))){
      const localArticles=getGermanArticles();
      const slug=germanRequest?.[1];
      const article=slug?localArticles.find(a=>a.slug===slug):null;
      if((slug&&!article)||!localArticles.length){
        return send(res,404,view.layout({title:'Seite nicht verfügbar',path,lang:'de',preview:true,
          content:'<div class="inner standard"><h1>Deutsche Fassung noch nicht verfügbar</h1><p><a href="/journal" hreflang="en">Zum englischen Journal</a></p></div>'}),html);
      }
      if(path==='/de/rss.xml')return send(res,200,rss(view.origin,localArticles,{title:'POSTLOGIC · Deutsch',path:'/de/journal',lang:'de'}),'application/rss+xml; charset=utf-8');
      const related=article?localArticles.filter(a=>a.slug!==slug&&a.tags.some(tag=>article.tags.includes(tag))).slice(0,3):[];
      return send(res,200,view.layout({path,lang:'de',preview:false,article,
        title:article?.title??'Journal',description:article?.summary??'Das deutsche POSTLOGIC-Journal.',
        languagePair:article?{en:articlePath(article),de:path}:{en:'/journal',de:path},languageQuery:url.search,globalLanguage:isCompleteLibrary(),
        content:article?germanStory(article,related,storage.approved(slug),articleBySlug[slug]):germanJournal(localArticles,url.searchParams.get('q')?.slice(0,100)??'',url.searchParams.get('topic'),url.searchParams.get('collection')),
      }),html);
    }
    if(production&&path==='/de/assistant'){
      const library=getGermanArticles();
      const id=url.searchParams.get('article'),action=url.searchParams.get('task');
      const article=library.find(a=>a.slug===id);
      const context=action?retrievalContext(library,{article:id,action,section:url.searchParams.get('section'),
        compare:url.searchParams.get('compare'),lang:'de'}):null;
      const configured=Boolean((key||broker)&&model);
      return send(res,200,view.layout({path,lang:'de',preview:false,title:'Frag POSTLOGIC',
        description:'Fragen an das deutsche POSTLOGIC-Journal.',languagePair:{en:'/assistant',de:path},languageQuery:url.search,globalLanguage:isCompleteLibrary(),
        assistantConfigured:configured,content:view.assistantPageGerman(article,configured,context,Boolean(action&&!context)),
      }),html);
    }
    if(production&&path==='/de/personal')return send(res,200,view.layout({
      path,lang:'de',preview:false,title:'Deine Leseliste',description:'Vorgemerkte Artikel und Sammlungen.',
      languagePair:{en:'/personal',de:path},globalLanguage:isCompleteLibrary(),content:view.personalGerman(),
    }),html);
    if(production&&path==='/de/api/library'){
      const translated=new Map(getGermanArticles().map(article=>[article.slug,article]));
      return json(res,200,{articles:articles.filter(a=>!a.status||a.status==='published').map(article=>{
        const german=translated.get(article.slug);
        return {slug:article.slug,title:german?.title??article.title,
          href:german?germanArticlePath(article):articlePath(article),lang:german?'de':'en'};
      })});
    }
    if(production&&path==='/de/about')return send(res,200,view.layout({
      path,lang:'de',preview:false,title:'Redaktionelle Methode',description:'So prüft und veröffentlicht POSTLOGIC seine Beiträge.',
      languagePair:{en:'/about',de:path},globalLanguage:isCompleteLibrary(),content:view.aboutGerman(),
    }),html);
    if(path==='/rss.xml') return send(res,200,rss(production?view.origin:pageOrigin,articles),'application/rss+xml; charset=utf-8');
    if(path==='/sitemap.xml'){
      const translated=production?getGermanArticles().map(germanArticlePath):[];
      const learning=['/today','/radar/today','/radar/interests','/signal-check','/brief','/research',
        '/research/compare','/learn','/evidence','/weekend',...guides.map(g=>'/weekend/'+g.id),
        '/try','/stack','/forecasts','/claims','/connection',...Object.keys(learningPaths).map(id=>'/path/'+id)];
      return send(res,200,sitemap(articles,[...(translated.length?['/de/journal',...translated]:[]),
        '/contribute','/de/contribute',...learning,...(production?['/de/','/de/about','/de/assistant','/de/personal',
          '/de/radar','/de/radar/methodology',...learning.map(href=>'/de'+href),...Object.keys(germanTopics).map(id=>'/de/topic/'+id),
          ...radar.editions().map(e=>'/de/radar/week/'+e.week),...radar.repositories().filter(inScope).map(germanRepoPath)]:[]),
        '/radar','/radar/methodology',...radar.editions().map(e=>'/radar/week/'+e.week),
        ...radar.repositories().filter(inScope).map(radarView.repoPath)]),xml);
    }
    if(path==='/api/library') return json(res,200,{
      topics,edges,mapStories:mapStoriesFor(articles),researchRelationships,repositories:graphProjects(),articles:articles.map(({slug,title,tags,summary})=>({slug,title,tags,summary}))
    });
    const asset=path.match(/^\/social\/([a-z0-9-]+?)(-instagram)?\.png$/);
    if (asset && Object.hasOwn(articleBySlug,asset[1])) return send(res,200,await social(articleBySlug[asset[1]],Boolean(asset[2])),'image/png');
    const languageQuery=()=>{
      const values=new URLSearchParams(url.search);values.delete('language');
      return values.size?'?'+values.toString():'';
    };
    const render=(title,description,content,article,status=200,languagePair=null)=>send(res,status,view.layout({title,description,path,content,article,languagePair,languageQuery:languageQuery(),globalLanguage:languagePair&&isCompleteLibrary(),preview:!production&&!publicRoute||isMod,assistantConfigured:Boolean((key||broker)&&model),radarOnly:publicRoute&&!previewAccess}),html);
    const paired=en=>production?{en,de:en==='/'?'/de/':'/de'+en}:null;
    if(path==='/'&&isCompleteLibrary()){
      res.setHeader('Cache-Control','private, no-store');
      const selected=url.searchParams.get('language');
      const remembered=/(?:^|;\s*)postlogic-language=de(?:;|$)/.test(req.headers.cookie??'');
      if(selected!=='en'&&remembered){
        res.setHeader('Location','/de/'+url.search);
        return send(res,302,'Weiterleitung');
      }
    }
    if(path==='/')return render('POSTLOGIC','An independent magazine about computing, software and the systems that shape both.',
      view.home(articles,graphProjects(),mapRepositories()),null,200,paired('/'));
    if(path==='/brief') return render('The Brief','A sourced technology briefing and research radar.',view.brief(),null,200,paired(path));
    if(path==='/journal') {
      const q=url.searchParams.get('q')?.slice(0,100)??'',tag=url.searchParams.get('topic')??'',collection=url.searchParams.get('collection')??'';
      const projects=q&&!collection?radar.repositories().filter(r=>inScope(r)&&(!tag||categories[r.category][1]===tag)&&[r.name,r.description,...r.topics].join(' ').toLowerCase().includes(q.toLowerCase())).slice(0,8):[];
      return render('The Journal','Search the POSTLOGIC reading room.',view.journal(q,tag,collection,articles,projects),null,200,
        production&&articles.some(a=>germanArticle(a,storage.localization,pairDir))?{en:'/journal',de:'/de/journal'}:null);
    }
    if(path==='/today'||path==='/radar/today'){
      const record=dailyEdition(),day=berlinDay(new Date());
      return render('Your reading briefing','A daily selection from the POSTLOGIC library.',todayPage(record,chooseBriefing(record?.items??[],parsePreferences(null),day),scope,day,articles,{
        topic:url.searchParams.get('event-topic')??'',type:url.searchParams.get('event-type')??'',
      }),null,200,paired(path));
    }
    if(path==='/radar/interests')return render('Your interests','Manage local topics and repositories.',`<div class="inner standard page-narrow"><h1>Your reading</h1>${interestsContent('radar')}</div>`,null,200,paired(path));
    if(path==='/radar') return render('Repo Radar','A source-led index of public GitHub projects.',radarView.radarHome(radar,{query:url.searchParams.get('q')?.slice(0,100)??'',category:url.searchParams.get('category')??'',page:Number(url.searchParams.get('page'))||1}),null,200,paired('/radar'));
    if(path==='/radar/methodology') return render('Repo Radar methodology','How open project signals and editorial evidence are evaluated.',radarView.radarMethod(radarConfig),null,200,paired(path));
    if(path==='/radar/admin') {
      const draft=radar.article(url.searchParams.get('article')??'',url.searchParams.get('hash')??'');
      return render('Repo Radar administration','Restricted workflow and review reports.',draft?radarView.radarDraft(draft,articleAnalysis(radar,draft),{
        confirmedAt:publicationConfirmation(confirmationDir,draft.hash),canConfirm:Boolean(confirmationDir&&radar.confirmable(draft)),
      }):radarView.radarAdmin(radar,radarConfig,broker));
    }
    const radarWeek=path.match(/^\/radar\/week\/(\d{4}-W(?:0[1-9]|[1-4]\d|5[0-3]))$/);
    if(radarWeek) {
      const edition=radar.edition(radarWeek[1],Number(url.searchParams.get('revision'))||undefined);
      if(edition) return render('Repo Radar · '+edition.week,'Archived observation edition.',radarView.radarWeek(edition,radar),null,200,paired(path));
    }
    if(path.startsWith('/radar/repos/')) {
      const name=path.slice('/radar/repos/'.length);
      let decoded;
      try{decoded=decodeURIComponent(name);}catch{decoded='';}
      if(repoName.test(decoded)) {
        const profile=radar.profile(decoded);
        if(profile) {
          if(path!==radarView.repoPath(profile.repo)) {res.setHeader('Location',radarView.repoPath(profile.repo));return send(res,301,'Repository address updated.');}
          return render(profile.repo.name,profile.repo.description,radarView.radarProfile(profile,radar,{publicOnly:!previewAccess}),null,200,paired(path));
        }
      }
    }
    if(path==='/learn')return render('Learn','Evidence, experiments and practical decisions.',learnHome(),null,200,paired(path));
    if(path==='/evidence')return render('Hype / Evidence','Trace technology claims back to original evidence.',evidencePage(articleBySlug),null,200,paired(path));
    if(path==='/try')return render('Try the idea','Interactive explanations of permissions and inference costs.',tryPage(),null,200,paired(path));
    if(dailyPath==='/signal-check'){
      res.setHeader('Cache-Control','no-cache');
      const today=berlinDay(options.signalNow?.()??new Date());
      const date=url.searchParams.get('date')??today;
      const mode=url.searchParams.get('mode')??'daily';
      const topic=url.searchParams.get('topic')??'';
      const calendar=options.signalCalendar??process.env.POSTLOGIC_SIGNAL_DIR;
      const edition=['daily','topic','evidence'].includes(mode)&&/^\d{4}-\d{2}-\d{2}$/.test(date)
        ?signalEdition(articles,{mode,topic,date,today,calendar}):null;
      if(germanDaily){
        if(!edition)return send(res,404,view.layout({title:'Ausgabe nicht verfügbar',path,lang:'de',preview:true,
          content:'<div class="inner standard"><h1>Ausgabe nicht verfügbar</h1><a href="/de/signal-check">Zu den verfügbaren Runden</a></div>'}),html);
        return germanPage('Signal Check','Fünf Fragen. Schärfe dein Urteilsvermögen.',
          signalPage(articles,edition,today,calendar,'de',getGermanArticles()),dailyPath);
      }
      if(!edition)return render('Edition unavailable','This Signal Check edition is unavailable.',`<div class="inner standard"><h1>Edition unavailable</h1><a href="/signal-check">Play available rounds</a></div>`,null,404);
      return render('Signal Check','Five questions. Sharpen your judgment.',signalPage(articles,edition,today,calendar),null,200,paired(path));
    }
    if(path==='/moderation/signal-check')return render('Signal Check review','Quiz provenance and validity.',signalModeration(articles));
    if(path==='/claims')return render('Claims to Watch','Track original public statements and source-based updates.',claimsPage(new Date()),null,200,paired(path));
    if(path==='/forecasts')return render('The Forecast Ledger','Dated forecasts with transparent evaluation criteria.',forecastPage(new Date()),null,200,paired(path));
    if(path==='/connection')return render('One surprising connection','A source-backed connection between technologies.',connectionPage(connectionFor(new Date()),articleBySlug),null,200,paired(path));
    if(path==='/weekend'||path.startsWith('/weekend/')){
      const guide=weekendPage(path.startsWith('/weekend/')?path.slice(9):null);
      if(guide)return render('Build this weekend','Hands-on, tested examples with original attribution.',guide,null,200,paired(path));
    }
    if(path==='/stack'){
      const choices=Object.fromEntries(['task','deployment','privacy','license'].map(key=>[key,url.searchParams.get(key)?.slice(0,40)]));
      return render('Choose your stack','Structured decisions using the documented POSTLOGIC library.',stackPage(choices.task?recommend(choices):null,choices),null,200,paired(path));
    }
    if(path==='/report')return render('Report content','Send a private notice about material on POSTLOGIC.',noticePage(noticeTarget()),null,200,paired(path));
    if(path==='/legal') return render('Legal notice','Operator and reporting contact for POSTLOGIC.',legalNotice(),null,200,paired(path));
    if(path==='/privacy') return render('Privacy','How POSTLOGIC handles visitor data.',privacyNotice(),null,200,paired(path));
    if(path==='/research/compare'){
      const selected=url.searchParams.getAll('item');
      const ids=selected.length||url.searchParams.has('selection')?selected:comparison.options.map(item=>item.id);
      return render('Compare with context','Compare approaches to self-hosted language model serving.',comparePage(ids,berlinDay(new Date())),null,200,paired(path));
    }
    if(path==='/research') return render('Research','Dossiers, learning paths, original sources and field experiments.',view.research(articles,radar.repositories().filter(inScope)),null,200,paired(path));
    if(path==='/personal') return render('Your reading','Personal reading list and followed topics.',view.personal(),null,200,paired(path));
    if(path==='/about') return render('Editorial method','Evidence first. Then what?',view.about(),null,200,production?{en:'/about',de:'/de/about'}:null);
    if(path==='/assistant'){
      const id=url.searchParams.get('article');
      const action=url.searchParams.get('task');
      const context=action?retrievalContext(articles,{article:id,action,section:url.searchParams.get('section'),compare:url.searchParams.get('compare')}):null;
      const article=articles.find(a=>a.slug===id&&(!a.status||a.status==='published'));
      return render('Ask POSTLOGIC','Explore the editorial library.',view.assistantPage(article,Boolean((key||broker)&&model),context,Boolean(action&&!context)),null,200,paired(path));
    }
    if(path==='/moderation/notices')return render('Content notices','Restricted notice and decision queue.',noticeAdmin(storage.notices.list()));
    if(path==='/moderation') return render('Moderation','Discussion moderation.','<p class="inner"><a href="/moderation/contributions">Contribution inbox</a></p>'+view.moderation(storage.queue()));
    const slug=path.split('/')[2];
    if(path==='/path/'+slug && Object.hasOwn(learningPaths,slug)) return render(learningPaths[slug].title,learningPaths[slug].intro,view.pathPage(slug),null,200,paired(path));
    if(path==='/topic/'+slug && Object.hasOwn(topics,slug)) return render(topics[slug].name,topics[slug].description,view.topicPage(slug,articles),null,200,paired(path));
    if(path==='/article/'+slug && Object.hasOwn(articleBySlug,slug)) {
      const a=articleBySlug[slug],translationPath=production&&germanArticle(a,storage.localization,pairDir)?'/de'+path:'';
      return render(a.title,a.summary,view.story(a,storage.approved(slug),previewAccess?articles:articles.filter(x=>x.radar),
        {radarOnly:!previewAccess,preview:!production&&!a.radar,translationPath}),a,200,
        translationPath?{en:path,de:translationPath}:null);
    }
    return render('Not found','That page is not in the library.','<div class="inner standard">'+view.intro('404','Page not found','The address may have changed.')+'<a href="/journal">Visit the journal</a></div>',null,404);
  }
  const server=http.createServer({requestTimeout:15000,headersTimeout:8000},(req,res)=>{
    handle(req,res).catch(error=>{
      if (res.headersSent) {res.end();return;}
      if(error instanceof AssistantError) {json(res,error.status,{error:error.message});return;}
      console.error('POSTLOGIC request failed:',error.code||error.name);
      send(res,500,'POSTLOGIC could not complete this request. Please try again.');
    });
  });
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,host,ok);});
  const address=server.address();
  localOrigin='http://'+(host.includes(':')?'['+host+']':host)+':'+address.port;
  return {url:localOrigin,close:()=>new Promise((ok,fail)=>server.close(error=>{
    identity.close();
    storage.close();
    radar.close();
    today.close();
    if(error) fail(error); else ok();
  }))};
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const app=await start();
  console.log('POSTLOGIC preview: '+app.url);
  for(const signal of ['SIGINT','SIGTERM']) process.once(signal,()=>app.close().then(()=>process.exit(0)));
}
