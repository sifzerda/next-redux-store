import {redirect,notFound} from 'next/navigation';
import {currentUser} from './auth';
export async function requireAdmin(){const u=await currentUser();if(!u)redirect('/login');if(u.role!=='ADMIN')notFound();return u;}
