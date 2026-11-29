"use server";
import { releaseReservation } from "@/lib/orderLifecycle";
import {requireAdmin} from '@/lib/admin';
import {prisma} from '@/lib/prisma';
import {revalidatePath} from 'next/cache';
import {nextFulfillment} from '@/lib/shop.mjs';
import {queueNotification} from '@/lib/notifications';
const text=(f,k)=>String(f.get(k)??'').trim();
export async function updateStock(f){await requireAdmin();const id=text(f,'id'),raw=text(f,'stock'),stock=Number(raw),expected=Number(text(f,'expected'));if(!raw||!Number.isSafeInteger(stock)||stock<0||stock>100000||!Number.isSafeInteger(expected))return;await prisma.product.updateMany({where:{id,stock:expected},data:{stock}});revalidatePath('/admin');revalidatePath('/');}
export async function updateOrder(f){await requireAdmin();const id=text(f,'id'),target=text(f,'target'),trackingNumber=text(f,'tracking');if(trackingNumber.length>100)return;await prisma.$transaction(async tx=>{const order=await tx.order.findUnique({where:{id}});if(!order||order.status!=='PAID'||nextFulfillment(order.fulfillment)!==target)return;const changed=await tx.order.updateMany({where:{id,status:'PAID',fulfillment:order.fulfillment},data:{fulfillment:target,...(target==='SHIPPED'?{trackingNumber}: {})}});if(changed.count&&target==='SHIPPED')await queueNotification(tx,await tx.order.findUniqueOrThrow({where:{id}}),'ORDER_SHIPPED');});revalidatePath('/admin');revalidatePath('/account');}
export async function reviewReturn(f){await requireAdmin();const id=text(f,'id'),status=text(f,'status');if(!['APPROVED','REJECTED'].includes(status))return;await prisma.returnRequest.updateMany({where:{id,status:'REQUESTED'},data:{status}});revalidatePath('/admin');revalidatePath('/account');}

export async function cancelDemoOrder(f) {
  await requireAdmin();
  if (process.env.NODE_ENV !== 'development') return;
  const id=text(f,'id');
  await prisma.$transaction(async tx=>{
    const order=await tx.order.findUnique({where:{id},include:{payments:true}});
    if (!order || order.status!=='PENDING' || order.payments.length!==1 || order.payments[0].provider!=='BANK_TRANSFER' || order.payments[0].status!=='PENDING') return;
    const changed=await tx.payment.updateMany({where:{id:order.payments[0].id,status:'PENDING'},data:{status:'CANCELLED'}});
    if(changed.count)await releaseReservation(tx,id);
  });
  revalidatePath('/admin/orders');revalidatePath('/admin/inventory');revalidatePath('/');
}
