import Link from 'next/link';
import {requireAdmin} from '@/lib/admin';
export default async function Layout({children}){await requireAdmin();return <main className="mx-auto max-w-6xl p-5 space-y-6"><nav className="flex flex-wrap gap-4"><Link href="/admin">Dashboard</Link><Link href="/admin/inventory">Inventory</Link><Link href="/admin/orders">Orders & returns</Link></nav>{children}</main>;}
