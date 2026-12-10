import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderEmail} from './email.mjs';

for (const name of ['order-confirmation','new-order','dispatch','contact-received']) {
  for (const language of ['sl','en']) {
    const template=readFileSync(new URL('../emails/'+name+'.'+language+'.html',import.meta.url),'utf8');
    const fields=Object.fromEntries(Array.from(template.matchAll(/{{(\w+)}}/g),match=>[match[1],'<&>']));
    const message=renderEmail(template,fields);
    assert.ok(message.subject);
    assert.match(message.html,/&lt;&amp;&gt;/);
    assert.doesNotMatch(message.html,/{{\w+}}/);
  }
}
assert.throws(()=>renderEmail('<title>{{orderId}}</title>',{orderId:'x\r\ny'}),/EMAIL_SUBJECT/);
assert.throws(()=>renderEmail('<title>{{orderId}}</title>',{}),/EMAIL_TEMPLATE_FIELD/);
