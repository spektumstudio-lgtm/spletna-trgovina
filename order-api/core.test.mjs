import assert from 'node:assert/strict';
import {catalog,validateOrder} from './core.mjs';
const base={termsAccepted:true,language:'sl',customer:{name:'Test',email:'test@example.com',address:'Test 1',postal:'3240',city:'Test',phone:'123'},items:[{sku:'ART-01',quantity:1}],expectedTotal:600};
assert.equal(Object.keys(catalog).length,33);
assert.equal(validateOrder(base).total,600);
assert.equal(validateOrder({...base,items:[{sku:'PACK-01',quantity:1}],expectedTotal:1450}).total,1450);
assert.equal(validateOrder({...base,items:[{sku:'ART-01',quantity:9}],expectedTotal:3150}).shipping,0);
for(const patch of [{expectedTotal:1},{termsAccepted:false},{items:[{sku:'ART-16',quantity:1}]},{items:[{sku:'ART-01',quantity:-1}]},{items:[{sku:'ART-01',quantity:1.5}]},{items:[{sku:'ART-01',quantity:1},{sku:'ART-01',quantity:1}]},{customer:{...base.customer,postal:'123'}},{items:[]}])assert.throws(()=>validateOrder({...base,...patch}));
console.log('Order validation tests passed');
