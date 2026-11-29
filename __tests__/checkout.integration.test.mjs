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
  process.env.NODE_ENV='development';
  for(const key of ['STRIPE_SECRET_KEY','PAYPAL_CLIENT_ID','SQUARE_ACCESS_TOKEN'])delete process.env[key];
  const config=existsSync('prisma.config.ts')?'prisma.config.ts':'prisma7.config.ts';
  const result=spawnSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy','--config',config],{encoding:'utf8',env:process.env});
  assert.equal(result.status,0,result.stderr||result.error?.message||result.stdout);
  ({prisma}=await import('../src/lib/prisma.js'));
  ({POST:checkout}=await import('../src/app/api/checkout/route.js'));
  ({GET:status}=await import('../src/app/api/payments/[paymentId]/route.js'));
  ({POST:simulate}=await import('../src/app/api/payments/[paymentId]/simulate/route.js'));
  const data={name:'Test product',description:'Test',price:1299,imageUrl:'https://example.com/test.png'};
  product=await prisma.product.create({data});
  inactive=await prisma.product.create({data:{...data,active:false}});
});
after(async()=>{try{await prisma?.$disconnect();}finally{if(dir)rmSync(dir,{recursive:true,force:true});}});
const body=(items,provider='BANK_TRANSFER',idempotencyKey=randomUUID())=>({items,provider,idempotencyKey});
const send=payload=>checkout(new Request(`${origin}/api/checkout`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)}));
const context=paymentId=>({params:Promise.resolve({paymentId})});
const simulation=(id,requestOrigin=origin)=>simulate(new Request(`${origin}/api/payments/${id}/simulate`,{method:'POST',headers:{origin:requestOrigin,host:'localhost:3000'}}),context(id));
test('checkout rejects malformed, empty, duplicate and excessive quantities',async()=>{
  const id=product.id;
  for(const items of [[],[{id,quantity:0}],[{id,quantity:21}],[{id,quantity:1.5}],[{id,quantity:1},{id,quantity:1}]])assert.equal((await send(body(items))).status,400);
  assert.equal((await send(body([{id,quantity:1}],'unknown'))).status,400);
  assert.equal((await send(body([{id,quantity:1}],'BANK_TRANSFER','bad-key'))).status,400);
  assert.equal((await checkout(new Request(`${origin}/api/checkout`,{method:'POST',body:'invalid json'}))).status,400);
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
  assert.equal(order.total,2598);assert.equal(order.items[0].unitPrice,1299);assert.equal(order.payments[0].amount,2598);assert.equal(order.payments.length,1);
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
  const again=await prisma.order.findUniqueOrThrow({where:{id:orderId}});assert.equal(+again.paidAt,+paid.paidAt);
  const final=await status(new Request(origin),context(paymentId));assert.equal((await final.json()).status,'SUCCEEDED');
});
