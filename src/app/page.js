import { prisma } from '@/lib/prisma';
import ProductCard from '@/components/ProductCard';
import Link from 'next/link';
import { SHOP } from '@/lib/shop.mjs';
export const dynamic='force-dynamic';
const sorts={newest:{createdAt:'desc'},priceAsc:{price:'asc'},priceDesc:{price:'desc'},name:{name:'asc'}};
export default async function Home({searchParams}) {
  const raw=await searchParams; const q=typeof raw.q==='string'?raw.q.slice(0,100):'', category=typeof raw.category==='string'?raw.category.slice(0,80):'', sort=Object.hasOwn(sorts,raw.sort)?raw.sort:'newest';
  const min=Number(raw.min),max=Number(raw.max), inStock=raw.stock==='1';
  const price={...(raw.min&&Number.isFinite(min)&&min>=0&&min<=21474836?{gte:Math.round(min*100)}:{}),...(raw.max&&Number.isFinite(max)&&max>=0&&max<=21474836?{lte:Math.round(max*100)}:{})};
  const where={active:true,...(q?{OR:[{name:{contains:q}},{description:{contains:q}},{variant:{contains:q}}]}:{}),...(category?{category}:{}),...(inStock?{stock:{gt:0}}:{}),...(Object.keys(price).length?{price}:{})};
  const [count,categories]=await Promise.all([prisma.product.count({where}),prisma.product.findMany({where:{active:true},distinct:['category'],select:{category:true},orderBy:{category:'asc'}})]);
  const pages=Math.max(1,Math.ceil(count/SHOP.pageSize)),page=Math.min(pages,Math.max(1,Math.trunc(Number(raw.page)||1)));
  const products=await prisma.product.findMany({where,orderBy:[sorts[sort],{id:'asc'}],skip:(page-1)*SHOP.pageSize,take:SHOP.pageSize});
  const href=n=>'/?'+new URLSearchParams({q,category,sort,min:typeof raw.min==='string'?raw.min:'',max:typeof raw.max==='string'?raw.max:'',stock:inStock?'1':'',page:String(n)});
  return <main className="mx-auto max-w-6xl p-5 space-y-6"><h1 className="text-3xl font-bold">Demo Store</h1><form className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4" action="/">
    <input name="q" aria-label="Search products" placeholder="Search products" defaultValue={q}/><select name="category" aria-label="Category" defaultValue={category}><option value="">All categories</option>{categories.map(c=><option key={c.category}>{c.category}</option>)}</select>
    <input name="min" aria-label="Minimum price" type="number" min="0" step=".01" placeholder="Min AUD" defaultValue={typeof raw.min==='string'?raw.min:''}/><input name="max" aria-label="Maximum price" type="number" min="0" step=".01" placeholder="Max AUD" defaultValue={typeof raw.max==='string'?raw.max:''}/>
    <select name="sort" aria-label="Sort" defaultValue={sort}><option value="newest">Newest</option><option value="priceAsc">Price: low to high</option><option value="priceDesc">Price: high to low</option><option value="name">Name</option></select><label><input type="checkbox" name="stock" value="1" defaultChecked={inStock}/> In stock only</label><button className="primary">Apply filters</button><Link href="/">Reset</Link></form>
    <p>{count} products</p><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{products.map(p=><ProductCard key={p.id} product={p}/>)}</div>{!count&&<p>No matching products.</p>}<nav className="flex gap-5">{page>1&&<Link href={href(page-1)}>Previous</Link>}<span>Page {page} of {pages}</span>{page<pages&&<Link href={href(page+1)}>Next</Link>}</nav></main>;
}
