"use server";
import {z} from 'zod';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {prisma} from '@/lib/prisma';
import {currentUser,signIn} from '@/lib/auth';
import {verifyPassword} from '@/lib/password.mjs';
import {limited} from '@/lib/security';
import {canReturn} from '@/lib/shop.mjs';
async function userRequired(){const u=await currentUser();if(!u)redirect('/login');return u;}
const text=(f,k)=>String(f.get(k)??'').trim();
export async function updateProfile(f){
 const u=await userRequired();const parsed=z.object({name:z.string().max(100),phone:z.string().max(40),email:z.string().email().max(254)}).safeParse({name:text(f,'name'),phone:text(f,'phone'),email:text(f,'email').toLowerCase()});
 if(!parsed.success)redirect('/account/profile?error=invalid');const data=parsed.data;
 if(data.email!==u.email){if(await limited('profile-email',u.id)||!await verifyPassword(String(f.get('password')??'').slice(0,129),(await prisma.user.findUniqueOrThrow({where:{id:u.id}})).passwordHash))redirect('/account/profile?error=password');}
 try{await prisma.$transaction(async tx=>{await tx.user.update({where:{id:u.id},data});if(data.email!==u.email)await tx.session.deleteMany({where:{userId:u.id}});});}catch(e){if(e.code==='P2002')redirect('/account/profile?error=email');throw e;}
 if(data.email!==u.email)await signIn(u.id);revalidatePath('/account/profile');redirect('/account/profile?saved=1');
}
export async function saveAddress(f){const u=await userRequired();const kind=text(f,'kind'),details=text(f,'details');if(!['SHIPPING','BILLING'].includes(kind)||details.length>500)redirect('/account/profile?error=invalid');if(!details)await prisma.address.deleteMany({where:{userId:u.id,kind}});else await prisma.address.upsert({where:{userId_kind:{userId:u.id,kind}},create:{userId:u.id,kind,details},update:{details}});revalidatePath('/account/profile');redirect('/account/profile?saved=1');}
export async function toggleWish(f){const u=await userRequired(),id=text(f,'id');if(id.length>128)return;if(text(f,'remove')==='1')await prisma.wishlist.deleteMany({where:{userId:u.id,productId:id}});else if(await prisma.product.findFirst({where:{id,active:true}}))await prisma.wishlist.upsert({where:{userId_productId:{userId:u.id,productId:id}},create:{userId:u.id,productId:id},update:{}});revalidatePath('/account/wishlist');revalidatePath(`/products/${id}`);}
export async function requestReturn(f){const u=await userRequired(),id=text(f,'id'),reason=text(f,'reason');if(reason.length<5||reason.length>1000)return;const order=await prisma.order.findFirst({where:{id,userId:u.id}});if(!order||!canReturn(order))return;await prisma.returnRequest.upsert({where:{orderId:id},create:{orderId:id,reason},update:{}});revalidatePath('/account');}
