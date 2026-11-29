import { currentUser } from '@/lib/auth';
import { z } from 'zod';
import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { availableProviders } from '@/lib/payments';
import { initializePayment } from '@/lib/payments/paymentService';
import { shippingCost, SHIPPING, productName, SHOP } from '@/lib/shop.mjs';
import { sameOrigin, limited } from '@/lib/security';
export const runtime = 'nodejs';
const schema = z.object({idempotencyKey:z.string().uuid(),provider:z.enum(['STRIPE','PAYPAL','SQUARE','BANK_TRANSFER']),items:z.array(z.object({id:z.string().min(1).max(128),quantity:z.number().int().min(1).max(SHOP.maxQuantity)})).min(1).max(SHOP.maxCartItems),expectedTotal:z.number().int().min(0).max(2147483647),email:z.string().trim().email().max(254),shippingMethod:z.enum(SHIPPING),shippingAddress:z.string().trim().min(8).max(500),billingAddress:z.string().trim().min(8).max(500)}).refine(({items})=>new Set(items.map(i=>i.id)).size===items.length);
const fail=(error,status)=>Response.json({error},{status});
const include={payments:true,items:{include:{product:true}}};
class CheckoutError extends Error {}
export async function POST(request) {
  if (!sameOrigin(request)) return fail('Forbidden',403);
  const parsed=schema.safeParse(await request.json().catch(()=>null));
  if (!parsed.success) return fail('Invalid checkout request',400);
  const {idempotencyKey,provider,items,email,shippingMethod,shippingAddress,billingAddress,expectedTotal}=parsed.data;
  if (!availableProviders().includes(provider)) return fail('Payment method not configured',503);
  const checkoutHash=createHash('sha256').update(JSON.stringify({provider,items:[...items].sort((a,b)=>a.id.localeCompare(b.id)),email,shippingMethod,shippingAddress,billingAddress,expectedTotal})).digest('hex');
  try {
    const userId=(await currentUser(request))?.id??null;
    let order=await prisma.order.findUnique({where:{idempotencyKey},include});
    if (!order) {
      if (await limited('checkout-global','all',300) || await limited('checkout',userId??email.toLowerCase(),15)) return fail('Too many checkout attempts',429);
      try {
        order=await prisma.$transaction(async tx=>{
          const lines=[];
          for (const {id,quantity} of [...items].sort((a,b)=>a.id.localeCompare(b.id))) {
            const product=await tx.product.findUnique({where:{id}});
            if (!product?.active || product.stock<quantity) throw new CheckoutError('Product unavailable or insufficient stock');
            const changed=await tx.product.updateMany({where:{id,active:true,stock:{gte:quantity}},data:{stock:{decrement:quantity}}});
            if (!changed.count) throw new CheckoutError('Insufficient stock');
            lines.push({productId:id,quantity,unitPrice:product.price,productName:productName(product)});
          }
          const subtotal=lines.reduce((sum,i)=>sum+i.unitPrice*i.quantity,0);
          let shipping; try {shipping=shippingCost(shippingMethod,subtotal);} catch(e){throw new CheckoutError(e.message);}
          const total=subtotal+shipping;
          if (total !== expectedTotal) throw new CheckoutError("Prices have changed. Remove and re-add the affected items before checkout.");
          return tx.order.create({data:{idempotencyKey,checkoutHash,userId,contactEmail:email,shippingMethod,shippingCost:shipping,shippingAddress,billingAddress,total,currency:SHOP.currency,stockReserved:true,items:{create:lines},payments:{create:{id:randomBytes(16).toString("base64url"),provider,amount:total,currency:SHOP.currency}}},include});
        });
      } catch(error) { if(error.code!=='P2002')throw error; order=await prisma.order.findUnique({where:{idempotencyKey},include}); }
    }
    if(!order||order.userId!==userId||order.checkoutHash!==checkoutHash)return fail('Checkout conflict',409);
    const payment=order.payments.find(p=>p.provider===provider);
    if(!payment)return fail('Existing checkout requires review',409);
    const result=await initializePayment(order,payment);
    return Response.json({orderId:order.id,paymentId:result.id,provider,status:result.status,checkoutUrl:result.status==='PROCESSING'?result.checkoutUrl:null});
  } catch(error){if(error instanceof CheckoutError)return fail(error.message,400);console.error('Checkout failed',error.code??error.name);return fail('Checkout unavailable. Retry the same checkout.',503);}
}
