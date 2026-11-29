import test from 'node:test';
import assert from 'node:assert/strict';
import { availableProviders, getPaymentGateway } from '../src/lib/payments/index.js';
const config={NODE_ENV:"development",NEXT_PUBLIC_APP_URL:'http://localhost:3000',STRIPE_SECRET_KEY:'test',STRIPE_WEBHOOK_SECRET:'test',PAYPAL_CLIENT_ID:'test',PAYPAL_CLIENT_SECRET:'test',SQUARE_ACCESS_TOKEN:'test',SQUARE_LOCATION_ID:'test',SQUARE_WEBHOOK_SIGNATURE_KEY:'test',SQUARE_WEBHOOK_URL:'http://localhost:3000/api/webhooks/square'};
function withEnv(values,fn){const saved=Object.fromEntries(Object.keys(config).map(k=>[k,process.env[k]]));try{for(const k of Object.keys(config))delete process.env[k];Object.assign(process.env,{NODE_ENV:"development"},values);return fn();}finally{for(const [k,v] of Object.entries(saved)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}}
test('only bank transfer available without configuration',()=>withEnv({},()=>assert.deepEqual(availableProviders(),['BANK_TRANSFER'])));
test('all configured gateways available',()=>withEnv(config,()=>assert.deepEqual(availableProviders(),['STRIPE','PAYPAL','SQUARE','BANK_TRANSFER'])));
test('incomplete credentials hide external providers',()=>withEnv({...config,STRIPE_WEBHOOK_SECRET:'',PAYPAL_CLIENT_SECRET:'',SQUARE_WEBHOOK_URL:''},()=>assert.deepEqual(availableProviders(),['BANK_TRANSFER'])));
test('gateway registry rejects invalid and inherited names',()=>{for(const name of ['unknown','constructor','__proto__'])assert.throws(()=>getPaymentGateway(name),/Unsupported provider/);});
test('all four gateway implementations expose expected methods',()=>{for(const name of ['STRIPE','PAYPAL','SQUARE','BANK_TRANSFER']){const g=getPaymentGateway(name);assert.equal(typeof g.createPayment,'function');assert.equal(typeof g.getPaymentStatus,'function');}});

test('production hides local bank transfer simulation',()=>withEnv({NODE_ENV:'production'},()=>assert.deepEqual(availableProviders(),[])));
