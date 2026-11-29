import test from 'node:test';
import assert from 'node:assert/strict';
import { makeStore } from '../src/store/index.js';
import { addItem, removeItem, setQuantity, clearCart, hydrateCart } from '../src/store/cartSlice.js';
const a={id:'a',name:'A',price:100};
const b={id:'b',name:'B',price:200};
function setup(){const store=makeStore();return {items:()=>store.getState().cart.items,ready:()=>store.getState().cart.ready,add:p=>store.dispatch(addItem(p)),remove:id=>store.dispatch(removeItem(id)),quantity:(id,quantity)=>store.dispatch(setQuantity({id,quantity})),clear:()=>store.dispatch(clearCart()),hydrate:items=>store.dispatch(hydrateCart(items))};}
test('store starts empty and not hydrated',()=>{const s=setup();assert.deepEqual(s.items(),[]);assert.equal(s.ready(),false);});
test('store adds and increments products',()=>{const s=setup();s.add(a);s.add(b);s.add(a);assert.deepEqual(s.items(),[{...a,quantity:2},{...b,quantity:1}]);});
test('store caps quantity and keeps previous state intact',()=>{const s=setup();s.add(a);const before=s.items();s.quantity(a.id,99);assert.equal(s.items()[0].quantity,20);assert.equal(before[0].quantity,1);s.quantity(a.id,0);assert.equal(s.items()[0].quantity,1);});
test('store removes and clears products',()=>{const s=setup();s.add(a);s.add(b);s.remove(a.id);assert.deepEqual(s.items(),[{...b,quantity:1}]);s.clear();assert.deepEqual(s.items(),[]);});
test('store sanitizes persisted cart',async()=>{const s=setup();await s.hydrate([null,{...a,quantity:99},{...b,price:-1,quantity:1}]);assert.deepEqual(s.items(),[{...a,quantity:20}]);});
test('Redux hydration sets ready and store instances are isolated',()=>{const aStore=setup();const bStore=setup();aStore.hydrate([{...a,quantity:1}]);assert.equal(aStore.ready(),true);assert.deepEqual(bStore.items(),[]);assert.equal(bStore.ready(),false);});
