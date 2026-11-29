import test, {before,after} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
let dir,prisma,checkout,status,simulate,product,inactive;
const origin='http://localhost:3000';
before(async()=>{
  dir=mkdtempSync(join(tmpdir(),'estore-test-'));
  // Never use the application's normal database or real payment credentials.
  process.env.DATABASE_URL='file:'+join(dir,'test.db').replaceAll('\\','/');
  process.env.NODE_ENV='development';process.env.NEXT_PUBLIC_APP_URL=origin;
  for(const key of ['STRIPE_SECRET_KEY','PAYPAL_CLIENT_ID','SQUARE_ACCESS_TOKEN','RESEND_API_KEY','EMAIL_RELAY_TOKEN'])delete process.env[key];
  const config=existsSync('prisma.config.ts')?'prisma.config.ts':'prisma7.config.ts';
  const result=spawnSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy','--config',config],{encoding:'utf8',env:process.env});
  assert.equal(result.status,0,result.stderr||result.error?.message||result.stdout);
  ({prisma}=await import('../src/lib/prisma.js'));
  ({POST:checkout}=await import('../src/app/api/checkout/route.js'));
  ({GET:status}=await import('../src/app/api/payments/[paymentId]/route.js'));
  ({POST:simulate}=await import('../src/app/api/payments/[paymentId]/simulate/route.js'));
  const data={name:'Test product',description:'Test',price:1299,stock:10,imageUrl:'https://example.com/test.png'};
  product=await prisma.product.create({data});
  inactive=await prisma.product.create({data:{...data,active:false}});
});
after(async()=>{try{await prisma?.$disconnect();}finally{if(dir)rmSync(dir,{recursive:true,force:true});}});
const body=(items,provider='BANK_TRANSFER',idempotencyKey=randomUUID())=>({items,provider,idempotencyKey,expectedTotal:items.reduce((n,i)=>n+1299*i.quantity,990),email:'guest@example.invalid',shippingMethod:'STANDARD',shippingAddress:'123 Test Street',billingAddress:'123 Test Street'});
const send=payload=>checkout(new Request(`${origin}/api/checkout`,{method:'POST',headers:{'content-type':'application/json',origin},body:JSON.stringify(payload)}));
const context=paymentId=>({params:Promise.resolve({paymentId})});
const simulation=(id,requestOrigin=origin)=>simulate(new Request(`${origin}/api/payments/${id}/simulate`,{method:'POST',headers:{origin:requestOrigin,host:'localhost:3000'}}),context(id));
test('checkout rejects malformed, empty, duplicate and excessive quantities',async()=>{
  const id=product.id;
  for(const items of [[],[{id,quantity:0}],[{id,quantity:21}],[{id,quantity:1.5}],[{id,quantity:1},{id,quantity:1}]])assert.equal((await send(body(items))).status,400);
  assert.equal((await send(body([{id,quantity:1}],'unknown'))).status,400);
  assert.equal((await send(body([{id,quantity:1}],'BANK_TRANSFER','bad-key'))).status,400);
  assert.equal((await checkout(new Request(`${origin}/api/checkout`,{method:'POST',headers:{origin},body:'invalid json'}))).status,400);
});
test('checkout rejects unavailable products and unconfigured gateway',async()=>{
  for(const id of [inactive.id,'missing'])assert.equal((await send(body([{id,quantity:1}]))).status,400);
  assert.equal((await send(body([{id:product.id,quantity:1}],'STRIPE'))).status,503);
});
test('bank checkout uses database price and is idempotent',async()=>{
  const payload=body([{id:product.id,quantity:2,price:1}]);
  const response=await send(payload);assert.equal(response.status,200);
  const first=await response.json();assert.equal(first.status,'PENDING');assert.equal(first.checkoutUrl,null);
  const order=await prisma.order.findUniqueOrThrow({where:{id:first.orderId},include:{items:true,payments:true}});
  assert.equal(order.total,3588);assert.equal(order.items[0].unitPrice,1299);assert.equal(order.payments[0].amount,3588);assert.equal(order.payments.length,1);assert.equal(order.shippingCost,990);assert.equal((await prisma.product.findUnique({where:{id:product.id}})).stock,8);
  const repeated=await send(payload);assert.equal(repeated.status,200);assert.deepEqual(await repeated.json(),first);
  assert.equal((await send({...payload,items:[{id:product.id,quantity:3}]})).status,409);
});
test('bank simulation rejects foreign origin and marks order paid exactly once',async()=>{
  const response=await send(body([{id:product.id,quantity:1}]));assert.equal(response.status,200);
  const {paymentId,orderId}=await response.json();
  assert.equal((await simulation(paymentId,'https://example.com')).status,403);
  assert.equal((await simulation('missing')).status,404);
  assert.equal((await status(new Request(origin),context('missing'))).status,404);
  const pending=await status(new Request(origin),context(paymentId));assert.equal((await pending.json()).status,'PENDING');
  const confirmed=await simulation(paymentId);assert.equal(confirmed.status,200);assert.equal((await confirmed.json()).status,'SUCCEEDED');
  const paid=await prisma.order.findUniqueOrThrow({where:{id:orderId}});assert.equal(paid.status,'PAID');assert.ok(paid.paidAt);
  assert.equal((await simulation(paymentId)).status,200);
  const again=await prisma.order.findUniqueOrThrow({where:{id:orderId}});assert.equal(+again.paidAt,+paid.paidAt);assert.equal(paid.fulfillment,'PROCESSING');assert.equal(await prisma.notification.count({where:{orderId}}),1);
  const final=await status(new Request(origin),context(paymentId));assert.equal((await final.json()).status,'SUCCEEDED');
});

test('foreign-origin checkout is rejected',async()=>{const response=await checkout(new Request(`${origin}/api/checkout`,{method:'POST',headers:{origin:'https://evil.invalid'},body:JSON.stringify(body([{id:product.id,quantity:1}]))}));assert.equal(response.status,403);});
test('stale totals and ineligible free shipping do not reserve stock',async()=>{const before=(await prisma.product.findUniqueOrThrow({where:{id:product.id}})).stock;for(const patch of [{expectedTotal:1},{shippingMethod:'FREE',expectedTotal:1299}])assert.equal((await send({...body([{id:product.id,quantity:1}]),...patch})).status,400);assert.equal((await prisma.product.findUniqueOrThrow({where:{id:product.id}})).stock,before);});
test('insufficient stock rolls back all reservation changes',async()=>{const before=(await prisma.product.findUniqueOrThrow({where:{id:product.id}})).stock;const unavailable=await prisma.product.create({data:{name:'Last item',description:'Test',price:1299,stock:0,imageUrl:''}});assert.equal((await send(body([{id:product.id,quantity:1},{id:unavailable.id,quantity:1}]))).status,400);assert.equal((await prisma.product.findUniqueOrThrow({where:{id:product.id}})).stock,before);});
test('confirmed failure releases reservation once',async()=>{const {confirmPayment}=await import('../src/lib/payments/confirmPayment.js');const initial=(await prisma.product.findUniqueOrThrow({where:{id:product.id}})).stock;const response=await send(body([{id:product.id,quantity:1}]));assert.equal(response.status,200);const {orderId,paymentId}=await response.json();assert.equal((await prisma.product.findUniqueOrThrow({where:{id:product.id}})).stock,initial-1);await confirmPayment(paymentId,false);assert.equal((await prisma.product.findUniqueOrThrow({where:{id:product.id}})).stock,initial);assert.equal((await prisma.order.findUniqueOrThrow({where:{id:orderId}})).status,'FAILED');await assert.rejects(confirmPayment(paymentId,false));assert.equal((await prisma.product.findUniqueOrThrow({where:{id:product.id}})).stock,initial);});

test('competing checkouts cannot oversell the final SKU',async()=>{const sku=await prisma.product.create({data:{name:'One remaining',description:'Test',price:1299,stock:1,imageUrl:''}});const responses=await Promise.all(['a','b'].map(name=>send({...body([{id:sku.id,quantity:1}]),email:`${name}@example.invalid`})));assert.equal(responses.filter(r=>r.status===200).length,1);assert.equal((await prisma.product.findUniqueOrThrow({where:{id:sku.id}})).stock,0);assert.equal(await prisma.orderItem.count({where:{productId:sku.id}}),1);});
test('account checkout and payment status are protected by session ownership',async()=>{const {createHash}=await import('node:crypto');const u=await prisma.user.create({data:{email:'owner@example.invalid',passwordHash:'test'}});const token='a'.repeat(64);await prisma.session.create({data:{tokenHash:createHash('sha256').update(token).digest('hex'),userId:u.id,expiresAt:new Date(Date.now()+60000)}});const payload={...body([{id:product.id,quantity:1}]),email:u.email};const headers={origin,'content-type':'application/json',cookie:`estore_session=${token}`};const response=await checkout(new Request(`${origin}/api/checkout`,{method:'POST',headers,body:JSON.stringify(payload)}));assert.equal(response.status,200);const {orderId,paymentId}=await response.json();assert.equal((await prisma.order.findUniqueOrThrow({where:{id:orderId}})).userId,u.id);assert.equal((await status(new Request(origin),context(paymentId))).status,404);assert.equal((await status(new Request(origin,{headers}),context(paymentId))).status,200);assert.equal((await send(payload)).status,409);});
