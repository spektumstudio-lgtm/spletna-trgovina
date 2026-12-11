import {createRemoteJWKSet,jwtVerify} from 'jose';
import html from './admin/index.html';
import script from './admin/app.js.txt';

let keys, issuer;
const headers = {
  'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
  'X-Robots-Tag':'noindex, nofollow',
  'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"
};
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{...headers,'Content-Type':'application/json'}});
const permittedTransitions = {received:['processing','cancelled'],processing:['dispatched','cancelled'],dispatched:['completed']};

async function authorized(request,env,url) {
  if (env.ADMIN_ENABLED!=='true'||!env.ACCESS_AUDIENCE||!env.ADMIN_EMAIL||!env.DB||
      url.hostname!==env.ADMIN_HOST||!/^https:\/\/[a-z\d-]+\.cloudflareaccess\.com$/.test(env.ACCESS_ISSUER||'')) return false;
  const token=request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return false;
  try {
    if (issuer!==env.ACCESS_ISSUER) {
      issuer=env.ACCESS_ISSUER;
      keys=createRemoteJWKSet(new URL('/cdn-cgi/access/certs',issuer));
    }
    const {payload}=await jwtVerify(token,keys,{issuer,audience:env.ACCESS_AUDIENCE,algorithms:['RS256'],requiredClaims:['exp','email']});
    return typeof payload.email==='string' && payload.email.toLowerCase()===env.ADMIN_EMAIL.toLowerCase();
  } catch {return false;}
}

export async function admin(request,env,url) {
  if (!await authorized(request,env,url)) return reply({ok:false},403);
  const path=url.pathname;
  if (request.method==='GET') {
    if (path==='/admin'||path==='/admin/') return new Response(html,{headers:{...headers,'Content-Type':'text/html;charset=utf-8'}});
    if (path==='/admin/app.js') return new Response(script,{headers:{...headers,'Content-Type':'text/javascript;charset=utf-8'}});
    if (path==='/admin/api/orders') {
      const {results}=await env.DB.prepare("SELECT order_id,created_at,status,json_extract(payload,'$.total') AS total FROM orders ORDER BY created_at DESC,rowid DESC LIMIT 100").all();
      return reply({orders:results});
    }
    const id=path.match(/^\/admin\/api\/orders\/(GDZ-\d+)$/)?.[1];
    if (id) {
      const order=await env.DB.prepare("SELECT order_id,created_at,status,carrier,tracking_number,dispatched_at,payload FROM orders WHERE order_id=?").bind(id).first();
      if (!order) return reply({ok:false},404);
      const {results:emails}=await env.DB.prepare("SELECT kind,status,attempts FROM order_email WHERE order_id=?").bind(id).all();
      return reply({...order,payload:JSON.parse(order.payload),emails});
    }
  }
  if (request.method==='POST' && request.headers.get('Origin')===url.origin) {
    const id=path.match(/^\/admin\/api\/orders\/(GDZ-\d+)$/)?.[1];
    if (!id) return reply({ok:false},404);
    const length=Number(request.headers.get('Content-Length'));
    if (!Number.isInteger(length)||length<1||length>2048||request.headers.get('Content-Type')!=='application/json') return reply({ok:false},400);
    let change;
    try{change=await request.json();}catch{return reply({ok:false},400);}
    const {from,to,carrier,tracking}=change||{};
    if (typeof from!=='string'||!Object.hasOwn(permittedTransitions,from)||!permittedTransitions[from].includes(to)) return reply({ok:false},400);
    if (to==='dispatched' && [carrier,tracking].some(v=>typeof v!=='string'||!v.trim()||v.length>100||/[\r\n]/.test(v))) return reply({ok:false},400);
    const result=to==='dispatched'
      ? await env.DB.prepare("UPDATE orders SET status=?,carrier=?,tracking_number=?,dispatched_at=CURRENT_TIMESTAMP WHERE order_id=? AND status=?").bind(to,carrier.trim(),tracking.trim(),id,from).run()
      : await env.DB.prepare("UPDATE orders SET status=? WHERE order_id=? AND status=?").bind(to,id,from).run();
    return result.meta.changes===1?reply({ok:true}):reply({ok:false},409);
  }
  return reply({ok:false},404);
}
