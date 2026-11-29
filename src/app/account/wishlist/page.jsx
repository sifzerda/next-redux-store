import {redirect} from 'next/navigation';
import {currentUser} from '@/lib/auth';
import {prisma} from '@/lib/prisma';
import ProductCard from '@/components/ProductCard';
import {toggleWish} from '../actions';
export default async function Wishlist(){const u=await currentUser();if(!u)redirect('/login');const wishes=await prisma.wishlist.findMany({where:{userId:u.id,product:{active:true}},include:{product:true},take:100});return <main className="mx-auto max-w-5xl p-6 space-y-4"><h1 className="text-3xl font-bold">Wishlist</h1>{!wishes.length&&<p>No saved products.</p>}<div className="grid gap-4 sm:grid-cols-3">{wishes.map(({product:p})=><div key={p.id}><ProductCard product={p}/><form action={toggleWish}><input type="hidden" name="id" value={p.id}/><input type="hidden" name="remove" value="1"/><button>Remove</button></form></div>)}</div></main>;}
