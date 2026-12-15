import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const PORT = Number(process.env.PORT || 8787);
const ADMIN_TOKEN = process.env.PP_ADMIN_TOKEN || '';
const ALLOWED_ORIGIN = process.env.PP_ALLOWED_ORIGIN || '*';
const DATA_DIR = process.env.PP_DATA_DIR || './data';
const FILE = path.join(DATA_DIR, 'peacetar-data.json');
const rate = new Map();
let db = { reports: [], news: [], tracks: [] };
await fs.mkdir(DATA_DIR, { recursive: true });
try { db = { ...db, ...JSON.parse(await fs.readFile(FILE, 'utf8')) }; } catch {}
async function persist() { const tmp = FILE + '.tmp'; await fs.writeFile(tmp, JSON.stringify(db, null, 2)); await fs.rename(tmp, FILE); }
function send(res, status, data) { res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store' }); res.end(JSON.stringify(data)); }
function cors(req, res) {
  const origin = req.headers.origin || '';
  if (ALLOWED_ORIGIN === '*' || origin === ALLOWED_ORIGIN) {
    res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN === '*' ? '*' : origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
}
async function body(req, limit=20000) {
  let raw=''; for await (const chunk of req) { raw += chunk; if (raw.length > limit) throw new Error('Payload too large'); }
  return raw ? JSON.parse(raw) : {};
}
function admin(req) {
  if (!ADMIN_TOKEN) return false;
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  return token.length === ADMIN_TOKEN.length && crypto.timingSafeEqual(Buffer.from(token), Buffer.from(ADMIN_TOKEN));
}
function rateLimit(req) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
  const now=Date.now(), old=rate.get(ip)||[]; const fresh=old.filter(t=>now-t<60000); fresh.push(now); rate.set(ip,fresh); return fresh.length<=12;
}
function safeUrl(value) { if (!value) return ''; try { const u=new URL(String(value)); return ['https:','http:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } }
const server=http.createServer(async(req,res)=>{
  cors(req,res); if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}
  const url=new URL(req.url,'http://localhost');
  try {
    if(req.method==='GET' && url.pathname==='/api/health') return send(res,200,{status:'ok',service:'peacetar-pink-api',version:'1.0.0'});
    if(req.method==='GET' && url.pathname==='/api/news') return send(res,200,{news:db.news.filter(n=>n.published!==false).slice(0,100)});
    if(req.method==='GET' && url.pathname==='/api/tracks') return send(res,200,{tracks:db.tracks.filter(t=>t.published!==false).slice(0,100)});
    if(req.method==='POST' && url.pathname==='/api/bug-reports') {
      if(!rateLimit(req)) return send(res,429,{error:'ส่งรายงานถี่เกินไป กรุณาลองใหม่ภายหลัง'});
      const x=await body(req,12000); const message=String(x.message||'').trim();
      if(message.length<8||message.length>1500) return send(res,400,{error:'รายละเอียดต้องมี 8–1500 ตัวอักษร'});
      const report={id:'PP-'+Date.now().toString(36).toUpperCase(),game:String(x.game||'app').slice(0,20),category:String(x.category||'อื่น ๆ').slice(0,80),message,contact:String(x.contact||'').slice(0,120),device:x.device&&typeof x.device==='object'?{platform:String(x.device.platform||'').slice(0,80),language:String(x.device.language||'').slice(0,20),screen:String(x.device.screen||'').slice(0,30),online:!!x.device.online}:null,at:new Date().toISOString(),status:'ใหม่'};
      db.reports.unshift(report); db.reports=db.reports.slice(0,5000); await persist(); return send(res,201,{ok:true,id:report.id});
    }
    if(url.pathname.startsWith('/api/admin/')) {
      if(!admin(req)) return send(res,401,{error:'ต้องยืนยันตัวตนผู้ดูแล'});
      if(req.method==='GET' && url.pathname==='/api/admin/reports') return send(res,200,{reports:db.reports.slice(0,500)});
      if(req.method==='GET' && url.pathname==='/api/admin/summary') return send(res,200,{reports:db.reports.length,news:db.news.length,tracks:db.tracks.length});
      if(req.method==='POST' && url.pathname==='/api/admin/news') {
        const x=await body(req,12000), title=String(x.title||'').trim(), text=String(x.body||'').trim();
        if(title.length<2||title.length>120||text.length<1||text.length>3000) return send(res,400,{error:'ข้อมูลข่าวไม่ถูกต้อง'});
        const item={id:crypto.randomUUID(),title,body:text,url:safeUrl(x.url),at:new Date().toISOString(),published:true};
        db.news.unshift(item);db.news=db.news.slice(0,500);await persist();return send(res,201,{ok:true,news:item});
      }
      if(req.method==='POST' && url.pathname==='/api/admin/tracks') {
        const x=await body(req,8000), title=String(x.title||'').trim();
        if(title.length<1||title.length>120) return send(res,400,{error:'ชื่อเพลงไม่ถูกต้อง'});
        const item={id:crypto.randomUUID(),title,url:safeUrl(x.url),date:String(x.date||'').slice(0,20),status:x.status==='upcoming'?'upcoming':'released',at:new Date().toISOString(),published:true};
        db.tracks.unshift(item);db.tracks=db.tracks.slice(0,500);await persist();return send(res,201,{ok:true,track:item});
      }
    }
    return send(res,404,{error:'Not found'});
  } catch(e) { return send(res,400,{error:e.message==='Payload too large'?'ข้อมูลมีขนาดใหญ่เกินไป':'คำขอไม่ถูกต้อง'}); }
});
server.listen(PORT,()=>console.log(`Peacetar Pink API listening on ${PORT}`));
