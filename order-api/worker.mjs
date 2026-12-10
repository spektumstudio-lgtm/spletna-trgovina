import {admin} from './admin.mjs';
import {validateOrder} from './core.mjs';
import {sendPending} from './email.mjs';
import {templates} from './email-templates.mjs';
export default {
 async scheduled(_event,env){await sendPending(env,templates);},
 async fetch(request,env){
 const url=new URL(request.url);
 if(url.pathname==="/admin"||url.pathname.startsWith("/admin/")){
   try{return await admin(request,env,url);}catch{return new Response(null,{status:503,headers:{"Cache-Control":"no-store"}});}
 }
 const origin=request.headers.get('Origin');const allowed=env.STORE_ORIGIN;
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
 if(allowed&&origin===allowed)headers['Access-Control-Allow-Origin']=allowed;
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(!allowed||origin!==allowed)return reply({ok:false,error:'ORIGIN'},403);
 if(request.method==='OPTIONS'){headers['Access-Control-Allow-Methods']='POST, OPTIONS';headers['Access-Control-Allow-Headers']='Content-Type';return new Response(null,{status:204,headers});}
 if(request.method!=='POST'||new URL(request.url).pathname!=='/orders')return reply({ok:false},404);
 if(env.ORDERS_ENABLED!=='true'||!env.DB||!env.ORDER_LIMITER||!env.RESEND_API_KEY||!env.ORDER_FROM)return reply({ok:false,error:'NOT_CONFIGURED'},503);
 const ip=request.headers.get('CF-Connecting-IP');if(!ip)return reply({ok:false},403);try{const limit=await env.ORDER_LIMITER.limit({key:ip});if(!limit.success)return reply({ok:false,error:'RATE_LIMIT'},429)}catch{return reply({ok:false,error:'UNAVAILABLE'},503)}
 if(request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')return reply({ok:false},415);
 let body,order;try{const reader=request.body?.getReader();if(!reader)return reply({ok:false},400);const decoder=new TextDecoder();let raw='',size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>20000){await reader.cancel();return reply({ok:false},413)}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode();body=JSON.parse(raw);if(typeof body.requestId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(body.requestId))throw Error('INVALID_REQUEST');order=validateOrder(body);}catch(e){return reply({ok:false,error:['INVALID_ORDER','INVALID_CUSTOMER','INVALID_ITEMS','PRICE_CHANGED','INVALID_REQUEST'].includes(e.message)?e.message:'INVALID_REQUEST'},400);}
 const payload=JSON.stringify(order);const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload))),x=>x.toString(16).padStart(2,'0')).join('');
 try{const id='GDZ-'+crypto.randomUUID();await env.DB.prepare('INSERT INTO orders (request_id, order_id, payload, payload_hash) VALUES (?, ?, ?, ?) ON CONFLICT(request_id) DO NOTHING').bind(body.requestId,id,payload,hash).run();const row=await env.DB.prepare('SELECT order_id,payload_hash FROM orders WHERE request_id=?').bind(body.requestId).first();if(!row||row.payload_hash!==hash)return reply({ok:false,error:'REQUEST_CONFLICT'},409);return reply({ok:true,orderId:row.order_id,total:order.total});}catch{return reply({ok:false,error:'UNAVAILABLE'},503);}
}};
