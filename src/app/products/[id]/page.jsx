import {notFound} from 'next/navigation';
import Link from 'next/link';
import {prisma} from '@/lib/prisma';
import {currentUser} from '@/lib/auth';
import {toggleWish} from '@/app/account/actions';
import ProductCard from '@/components/ProductCard';
export default async function Product({params}) {
 const {id}=await params;const p=await prisma.product.findUnique({where:{id}});if(!p?.active)notFound();
 const user=await currentUser();const [variants,wish]=await Promise.all([p.family?prisma.product.findMany({where:{family:p.family,active:true},orderBy:{variant:'asc'}}):[],user?prisma.wishlist.findUnique({where:{userId_productId:{userId:user.id,productId:id}}}):null]);
 return <main className="mx-auto max-w-3xl p-6 space-y-4"><Link href="/">Back to catalogue</Link>{p.imageUrl && /^https:\/\//i.test(p.imageUrl) && <img src={p.imageUrl} alt={p.name} width={720} height={480} className="max-h-80 w-full rounded border object-contain" referrerPolicy="no-referrer" />}<ProductCard product={p}/><p>{p.stock} available</p>{variants.length>1&&<div className="flex flex-wrap gap-4"><strong>Variants:</strong>{variants.map(v=><Link key={v.id} href={`/products/${v.id}`} className="rounded border p-2" aria-current={v.id===id?'page':undefined}>{v.variant||v.name} ({v.stock} available)</Link>)}</div>}{user?<form action={toggleWish}><input type="hidden" name="id" value={id}/><input type="hidden" name="remove" value={wish?'1':'0'}/><button className="primary">{wish?'Remove from wishlist':'Save to wishlist'}</button></form>:<Link href="/login">Sign in to save to wishlist</Link>}</main>;
}
