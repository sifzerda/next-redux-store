import 'dotenv/config';
import {prisma} from '../src/lib/prisma.js';
try{const email=process.argv[2]?.trim().toLowerCase();if(!email)throw new Error('Usage: npm run admin:promote -- email@example.com');const u=await prisma.user.update({where:{email},data:{role:'ADMIN'}});console.log(`Administrator enabled for ${u.email}`);}finally{await prisma.$disconnect();}
