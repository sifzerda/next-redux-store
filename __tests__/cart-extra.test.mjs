import test from 'node:test';
import assert from 'node:assert/strict';
import { add, change, clean, quantity, cartTotal, money } from '../src/lib/cart.mjs';
const a = { id: 'a', name: 'A', price: 1299 };
const b = { id: 'b', name: 'B', price: 501 };
test('adding products preserves order and excludes extra fields', () => {
  const first = add([], {...a, secret: true});
  assert.deepEqual(add(first,b), [{...a,quantity:1},{...b,quantity:1}]);
  assert.deepEqual(first,[{...a,quantity:1}]);
});
test('changing one item retains unrelated item identity', () => {
  const items = add(add([],a),b);
  const next = change(items,'a',4);
  assert.equal(next[1],items[1]);
  assert.equal(items[0].quantity,1);
});
test('quantity normalizes invalid and fractional numbers', () => {
  for (const [input,expected] of [[NaN,1],[Infinity,1],['3',1],[-5,1],[3.9,3],[99,20]]) assert.equal(quantity(input),expected);
});
test('unknown product quantity does not change values', () => {
  const items=add([],a);
  assert.deepEqual(change(items,'missing',5),items);
});
test('persisted cart rejects invalid prices and nonarrays', () => {
  assert.deepEqual(clean(null),[]);
  assert.deepEqual(clean({}),[]);
  assert.deepEqual(clean([-1,1.5,Infinity,NaN].map(price=>({...a,price,quantity:1}))),[]);
});
test('persisted cart limits distinct items and strips extra fields', () => {
  const items=clean(Array.from({length:55},(_,i)=>({...a,id:String(i),quantity:2,extra:true})));
  assert.equal(items.length,50);
  assert.deepEqual(items[0],{...a,id:'0',quantity:2});
});
test('empty and mixed totals use integer cents', () => {
  assert.equal(cartTotal([]),0);
  assert.equal(cartTotal(change(add(add([],a),b),'a',2)),3099);
  assert.equal(money(3099),'$30.99');
  assert.equal(money(0),'$0.00');
});
