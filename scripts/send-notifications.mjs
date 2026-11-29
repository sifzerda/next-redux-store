import 'dotenv/config';
import {prisma} from '../src/lib/prisma.js';
const resend = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
const url = resend ? 'https://api.resend.com/emails' : process.env.EMAIL_RELAY_URL;
const token = resend ? process.env.RESEND_API_KEY : process.env.EMAIL_RELAY_TOKEN;
try {
  if (!url || !token || new URL(url).protocol !== 'https:') throw new Error('Configure RESEND_API_KEY and EMAIL_FROM, or an HTTPS email relay.');
  const sendBatch = async () => {
  const pending = await prisma.notification.findMany({where:{sentAt:null},take:50,orderBy:{id:'asc'}});
  for (const n of pending) {
    try {
      const message = {to:[n.recipient],subject:n.subject,text:n.body};
      const body = resend ? {...message,from:process.env.EMAIL_FROM} : {...message,to:n.recipient,idempotencyKey:n.id};
      const response = await fetch(url,{method:'POST',redirect:'error',headers:{authorization:`Bearer ${token}`,'content-type':'application/json','idempotency-key':n.id},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
      if (!response.ok) throw new Error(`Email provider HTTP ${response.status}`);
      await prisma.notification.update({where:{id:n.id},data:{sentAt:new Date(),attempts:{increment:1},lastError:null}});
    } catch (error) {
      await prisma.notification.update({where:{id:n.id},data:{attempts:{increment:1},lastError:String(error.message).slice(0,200)}});
      process.exitCode=1;
    }
  }
  if (pending.length) console.log(`Processed ${pending.length} queued notifications`);
  };
  if (process.argv.includes('--watch')) {
    const { setTimeout: delay } = await import('node:timers/promises');
    console.log('Email worker running. Press Ctrl+C to stop.');
    while (true) { await sendBatch(); await delay(30000); }
  } else { await sendBatch(); }
} finally { await prisma.$disconnect(); }
