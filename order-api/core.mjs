export const catalog = {
  "ART-30": {
    "name": "Ribbons All the Way",
    "cents": 350
  },
  "ART-29": {
    "name": "Little Christmas Tree",
    "cents": 350
  },
  "ART-28": {
    "name": "Christmas Spirit",
    "cents": 350
  },
  "ART-27": {
    "name": "Green Christmas",
    "cents": 350
  },
  "ART-26": {
    "name": "Red Stripe Christmas",
    "cents": 350
  },
  "ART-25": {
    "name": "Holiday Ribbons",
    "cents": 350
  },
  "ART-24": {
    "name": "Red Christmas",
    "cents": 350
  },
  "ART-23": {
    "name": "Holiday Cheer",
    "cents": 350
  },
  "ART-22": {
    "name": "Shiny Star",
    "cents": 350
  },
  "ART-21": {
    "name": "Sparkle Christmas Tree",
    "cents": 350
  },
  "ART-20": {
    "name": "Holiday Season",
    "cents": 350
  },
  "ART-19": {
    "name": "Funky Christmas",
    "cents": 350
  },
  "ART-18": {
    "name": "Simple Christmas",
    "cents": 350
  },
  "ART-17": {
    "name": "Simple Tree",
    "cents": 350
  },
  "ART-15": {
    "name": "Snowman",
    "cents": 350
  },
  "ART-14": {
    "name": "Pinky Christmas",
    "cents": 350
  },
  "ART-13": {
    "name": "Sparkle",
    "cents": 350
  },
  "ART-12": {
    "name": "Ho Ho Ho",
    "cents": 350
  },
  "ART-11": {
    "name": "Jolly Season",
    "cents": 350
  },
  "ART-10": {
    "name": "Feliz Navidad",
    "cents": 350
  },
  "ART-09": {
    "name": "Mr. Nut",
    "cents": 350
  },
  "ART-08": {
    "name": "Jingle Bells",
    "cents": 350
  },
  "ART-07": {
    "name": "Christmas Joy",
    "cents": 350
  },
  "ART-06": {
    "name": "Christmas Carol",
    "cents": 350
  },
  "ART-05": {
    "name": "Christmas Day",
    "cents": 350
  },
  "ART-04": {
    "name": "The Nutcracker",
    "cents": 350
  },
  "ART-03": {
    "name": "Christmas Star",
    "cents": 350
  },
  "ART-02": {
    "name": "Christmas Ball",
    "cents": 350
  },
  "ART-01": {
    "name": "Christmas Tree",
    "cents": 350
  },
  "PACK-01": {
    "name": "Merry & Bright",
    "cents": 1200
  },
  "PACK-02": {
    "name": "Pinkmas",
    "cents": 1200
  },
  "PACK-03": {
    "name": "Merry in Type",
    "cents": 1200
  },
  "PACK-04": {
    "name": "Candy & Cheer",
    "cents": 1200
  },
  "PACK-05": {
    "name": "Christmas Heritage",
    "cents": 1800
  }
};
export function validateOrder(body) {
 if(!body || body.termsAccepted!==true || !['sl','en'].includes(body.language)) throw Error('INVALID_ORDER');
 const customer={}; const limits={name:150,email:254,address:250,postal:4,city:100,phone:50,company:150,apartment:100,note:2000};
 for(const [key,max] of Object.entries(limits)){const v=body.customer?.[key]??'';if(typeof v!=='string'||v.length>max)throw Error('INVALID_CUSTOMER');customer[key]=v.trim();}
 for(const k of ['name','email','address','postal','city','phone'])if(!customer[k])throw Error('INVALID_CUSTOMER');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)||/[\r\n]/.test(customer.email)||!/^\d{4}$/.test(customer.postal))throw Error('INVALID_CUSTOMER');
 if(!Array.isArray(body.items)||!body.items.length||body.items.length>Object.keys(catalog).length)throw Error('INVALID_ITEMS');
 const seen=new Set();let subtotal=0;
 const items=body.items.map(({sku,quantity})=>{if(typeof sku!=='string'||!Object.hasOwn(catalog,sku)||seen.has(sku)||!Number.isSafeInteger(quantity)||quantity<1||quantity>999)throw Error('INVALID_ITEMS');seen.add(sku);const {name,cents}=catalog[sku];subtotal+=cents*quantity;return {sku,name,quantity,unitCents:cents};}).sort((a,b)=>a.sku.localeCompare(b.sku));
 const shipping=subtotal<=3000?250:0,total=subtotal+shipping;
 if(body.expectedTotal!==total)throw Error('PRICE_CHANGED');
 return {customer,items,subtotal,shipping,total,language:body.language,termsAccepted:true};
}
