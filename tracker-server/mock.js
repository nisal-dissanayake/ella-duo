// Runs the real Code.gs with stand-ins for Google's services, plus the static app.
const http=require('http'),fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const props={},cache={};let upstream=()=>({code:200,body:{}});const calls=[];
const ctx={console,JSON,Date,Math,isFinite,
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperty:(k,v)=>{props[k]=v},deleteProperty:k=>{delete props[k]}})},
 CacheService:{getScriptCache:()=>({get:k=>cache[k]&&cache[k].e>Date.now()?cache[k].v:null,put:(k,v,s)=>{if(v.length>1e5)throw Error('too big');cache[k]={v,e:Date.now()+s*1000}},remove:k=>{delete cache[k]}})},
 LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},Utilities:{getUuid:()=>crypto.randomUUID(),DigestAlgorithm:{SHA_256:1},computeDigest:(a,s)=>[...crypto.createHash('sha256').update(s).digest()].map(b=>b>127?b-256:b)},
 ContentService:{MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>t})},UrlFetchApp:{fetch:(u,o)=>{calls.push([u,o]);const r=upstream(u,o);return{getResponseCode:()=>r.code,getContentText:()=>JSON.stringify(r.body)}}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+'/Code.gs','utf8'),ctx);
const post=o=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify(o)}}));
module.exports={ctx,props,cache,post,calls,setUp:f=>upstream=f};
const T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',png:'image/png',webp:'image/webp',woff2:'font/woff2'};
module.exports.serve=(port)=>http.createServer((q,r)=>{if(q.method==='POST'){let b='';q.on('data',c=>b+=c).on('end',()=>r.end(ctx.doPost({postData:{contents:b}})));return}
 const f=path.join(__dirname,'../public/track',q.url==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.statusCode=404;return r.end()}r.setHeader('content-type',T[f.split('.').pop()]||'');r.end(fs.readFileSync(f))}).listen(port);
