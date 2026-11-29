import test from "node:test";
import assert from "node:assert/strict";
import { add, change, clean, cartTotal, money } from "../src/lib/cart.mjs";
const p = { id: "a", name: "A", price: 125 };
test("add and cap quantity", () => { let items = []; for (let i=0;i<25;i++) items=add(items,p); assert.equal(items[0].quantity,20); });
test("quantity and immutable update", () => { const items=add([],p); assert.equal(change(items,"a",0)[0].quantity,1); assert.equal(change(items,"a",9)[0].quantity,9); assert.equal(items[0].quantity,1); });
test("clean invalid and duplicate persistence", () => { assert.deepEqual(clean([null,{}, {...p,quantity:2}, {...p,quantity:99}]), [{...p,quantity:20}]); });
test("integer cents totals", () => { assert.equal(cartTotal(change(add([],p),"a",3)),375); assert.equal(money(375),"$3.75"); });
test("limit distinct products", () => { let items=[]; for(let i=0;i<55;i++) items=add(items,{...p,id:String(i)}); assert.equal(items.length,50); });
