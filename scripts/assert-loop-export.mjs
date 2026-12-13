import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'parse5';

const file = 'dist/index.html';
const doc = parse(readFileSync(file, 'utf8'));
const attrs = node => Object.fromEntries(node.attrs.map(({name,value}) => [name,value]));
// Traverse real HTML elements only, never JS payloads or template fragments.
function* elements(parent) {
  for (const node of parent.childNodes ?? []) {
    if (!node.tagName || ['script','template','noscript','style'].includes(node.tagName)) continue;
    yield node;
    yield* elements(node);
  }
}
function one(parent, tag, required = {}) {
  const matches = [...elements(parent)].filter(node => (!tag || node.tagName === tag) &&
    Object.entries(required).every(([key,value]) => attrs(node)[key] === value));
  const label = `${file}: ${tag} ${JSON.stringify(required)}`;
  assert.equal(matches.length, 1, label);
  for (let node = matches[0]; node?.tagName; node = node.parentNode) {
    const a = attrs(node);
    assert.ok(!('hidden' in a || 'inert' in a || 'disabled' in a || a['aria-hidden'] === 'true' ||
      (node.tagName === 'details' && !('open' in a)) || /display:\s*none|visibility:\s*hidden/i.test(a.style)), label);
  }
  return matches[0];
}
const main = one(doc,'main');
const form = one(main,'form');
assert.equal(one(doc,'form',{'data-capability':'loop','data-operation':'tool-spec','data-tool':'loop','data-state':'idle'}), form);
for (const id of ['amount','first','second','third']) {
  one(form,'input',{'data-tool-input':id,type:'text',inputmode:'decimal'});
}
for (const id of ['base','to0','to1']) one(form,'select',{'data-tool-input':id});
const submit = one(form,'button',{type:'submit','data-jtbd-action':'loop'});
for (const button of elements(form)) {
  if (button.tagName === 'button' && button !== submit) assert.equal(attrs(button).type,'button');
}
one(form,null,{'data-tool-output':'loop'});
console.log(`${file}: loop form verified`);
