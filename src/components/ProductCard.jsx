"use client";
import Link from 'next/link';
import { useCartActions,useCartReady } from '@/store/cart';
import { money } from '@/lib/cart.mjs';
import { productName } from '@/lib/shop.mjs';
export default function ProductCard({product}) {
 const {addItem}=useCartActions(),ready=useCartReady();
 return <article className="rounded-xl border p-4 space-y-3"><Link href={`/products/${product.id}`}><h2 className="text-xl font-semibold">{productName(product)}</h2></Link><p className="text-sm opacity-75">{product.category} · {product.stock>0?'In stock':'Sold out'}</p><p className="text-sm">{product.description}</p><p className="font-bold">{money(product.price)}</p><button className="primary" disabled={!ready||!product.stock} onClick={()=>addItem({id:product.id,name:productName(product),price:product.price})}>Add to cart</button></article>;
}
