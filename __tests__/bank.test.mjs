import test from 'node:test';
import assert from 'node:assert/strict';
import { bankTransferGateway } from '../src/lib/payments/bankTransfer.js';
test('bank transfer creates deterministic pending payment without redirect', async () => {
  const input={payment:{id:'demo-1'}};
  const expected={providerPaymentId:'BANK-demo-1',checkoutUrl:null,status:'PENDING'};
  assert.deepEqual(await bankTransferGateway.createPayment(input),expected);
  assert.deepEqual(await bankTransferGateway.createPayment(input),expected);
});
test('bank transfer returns recorded status', async () => {
  for(const status of ['PENDING','SUCCEEDED','FAILED','CANCELLED']) assert.equal(await bankTransferGateway.getPaymentStatus({payment:{status}}),status);
});
