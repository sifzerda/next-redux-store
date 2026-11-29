"use client";
import Link from 'next/link';
import {useCartItems,useCartReady} from '@/store/cart';
import {money,cartTotal} from '@/lib/cart.mjs';
export default function MiniCart(){const items=useCartItems(),ready=useCartReady();return <details className="relative"><summary className="cursor-pointer">Cart ({ready?items.reduce((n,i)=>n+i.quantity,0):0})</summary><div className="absolute right-0 top-full z-20 w-[min(18rem,85vw)] rounded border bg-background p-4 shadow-lg space-y-2">{items.slice(0,6).map(i=><p key={i.id}>{i.name} × {i.quantity}</p>)}{items.length>6&&<p>And {items.length-6} more</p>}<strong>{money(cartTotal(items))}</strong><Link className="block" href="/cart">View cart & checkout</Link></div></details>;}
