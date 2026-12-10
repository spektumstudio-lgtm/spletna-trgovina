import {validateOrder} from './core.mjs';
export default {async fetch(request,env){
 const origin=request.headers.get('Origin');const allowed=env.STORE_ORIGIN;
 const headers={'Content-Type':'application/json','Cache-Control':'no-store','Vary':'Origin'};
 if(origin===allowed)headers['Access-Control-Allow-Origin']=allowed;
 const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(origin!==allowed)return reply({ok:false,error:'ORIGIN'},403);
 if(request.method==='OPTIONS'){headers['Access-Control-Allow-Methods']='POST, OPTIONS';headers['Access-Control-Allow-Headers']='Content-Type';return new Response(null,{status:204,headers});}
 if(request.method!=='POST'||new URL(request.url).pathname!=='/orders')return reply({ok:false},404);
 if(!env.DB)return reply({ok:false,error:'NOT_CONFIGURED'},503);
 let body,order;try{const raw=await request.text();if(raw.length>20000)return reply({ok:false},413);body=JSON.parse(raw);if(typeof body.requestId!=='string'||!/^[a-f0-9-]{36}$/i.test(body.requestId))throw Error('INVALID_REQUEST');order=validateOrder(body);}catch(e){return reply({ok:false,error:['INVALID_ORDER','INVALID_CUSTOMER','INVALID_ITEMS','PRICE_CHANGED','INVALID_REQUEST'].includes(e.message)?e.message:'INVALID_REQUEST'},400);}
 const payload=JSON.stringify(order);const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payload))),x=>x.toString(16).padStart(2,'0')).join('');
 try{const id='GDZ-'+crypto.randomUUID();await env.DB.prepare('INSERT INTO orders (request_id, order_id, payload, payload_hash) VALUES (?, ?, ?, ?) ON CONFLICT(request_id) DO NOTHING').bind(body.requestId,id,payload,hash).run();const row=await env.DB.prepare('SELECT order_id,payload_hash FROM orders WHERE request_id=?').bind(body.requestId).first();if(!row||row.payload_hash!==hash)return reply({ok:false,error:'REQUEST_CONFLICT'},409);return reply({ok:true,orderId:row.order_id});}catch{return reply({ok:false,error:'UNAVAILABLE'},503);}
}};
