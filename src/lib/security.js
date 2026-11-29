import { createHash } from 'node:crypto';
import { prisma } from './prisma';
export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try { return new URL(origin).origin === new URL(process.env.NEXT_PUBLIC_APP_URL || request.url).origin; } catch { return false; }
}
export async function limited(scope, identifier, max = 8, minutes = 15) {
  const now = Date.now(), window = minutes*60000, bucket = Math.floor(now/window);
  const key = createHash('sha256').update(`${scope}:${identifier}:${bucket}`).digest('hex');
  const record = await prisma.rateLimit.upsert({where:{key},create:{key,expiresAt:new Date((bucket+1)*window)},update:{count:{increment:1}}});
  return record.count > max;
}
