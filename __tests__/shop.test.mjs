import test from 'node:test';
import assert from 'node:assert/strict';
import {shippingCost,SHOP,productName,nextFulfillment,canReturn} from '../src/lib/shop.mjs';
test('standard and express shipping in integer cents',()=>{assert.equal(shippingCost('STANDARD',0),990);assert.equal(shippingCost('EXPRESS',100),1990)});
test('free shipping eligibility is enforced',()=>{assert.throws(()=>shippingCost('FREE',SHOP.freeShipping-1));assert.equal(shippingCost('FREE',SHOP.freeShipping),0);assert.throws(()=>shippingCost('OTHER',99999))});
test('variant name preserves SKU option',()=>{assert.equal(productName({name:'Shoe',variant:'Black / 9'}),'Shoe — Black / 9');assert.equal(productName({name:'Shoe'}),'Shoe')});
test('fulfillment transitions cannot skip',()=>{assert.equal(nextFulfillment('PROCESSING'),'SHIPPED');assert.equal(nextFulfillment('SHIPPED'),'DELIVERED');assert.equal(nextFulfillment('DELIVERED'),null)});
test('only paid delivered orders qualify for returns',()=>{assert.ok(canReturn({status:'PAID',fulfillment:'DELIVERED'}));assert.ok(!canReturn({status:'PAID',fulfillment:'SHIPPED'}));assert.ok(!canReturn({status:'PENDING',fulfillment:'DELIVERED'}))});
