import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import webpush, { type PushSubscription } from 'web-push';

export function getDataDir() {
  return process.env.DATA_DIR || (existsSync('/data') ? '/data' : path.join(process.cwd(), '.data'));
}

function getSubsFilePath() {
  return path.join(getDataDir(), 'push-subscriptions.json');
}

export function getVapidConfig() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY || '';
  const privateKey = process.env.VAPID_PRIVATE_KEY || '';
  const subject = process.env.VAPID_SUBJECT || 'mailto:tataleewan@gmail.com';
  return { publicKey, privateKey, subject, configured: Boolean(publicKey && privateKey) };
}

export async function getSubscriptions(): Promise<PushSubscription[]> {
  try {
    const filePath = getSubsFilePath();
    if (!existsSync(filePath)) return [];
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeSubscriptions(subs: PushSubscription[]) {
  const filePath = getSubsFilePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(subs, null, 2), 'utf-8');
  await fs.rename(tmpPath, filePath);
}

export async function saveSubscription(sub: PushSubscription) {
  if (!sub?.endpoint) return;
  const subs = await getSubscriptions();
  const filtered = subs.filter((s) => s.endpoint !== sub.endpoint);
  filtered.push(sub);
  await writeSubscriptions(filtered);
}

export async function removeSubscription(endpoint: string) {
  if (!endpoint) return;
  const subs = await getSubscriptions();
  const filtered = subs.filter((s) => s.endpoint !== endpoint);
  await writeSubscriptions(filtered);
}

export async function sendPushToAll(payload: { title: string; body: string; url?: string }) {
  const { publicKey, privateKey, subject, configured } = getVapidConfig();
  if (!configured) return { sent: 0, total: 0, configured: false };

  webpush.setVapidDetails(subject, publicKey, privateKey);
  const subs = await getSubscriptions();
  if (subs.length === 0) return { sent: 0, total: 0, configured: true };

  const bodyStr = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || '/',
  });

  let sent = 0;
  const expiredEndpoints: string[] = [];

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(sub, bodyStr);
        sent++;
      } catch (err: unknown) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          expiredEndpoints.push(sub.endpoint);
        }
      }
    })
  );

  if (expiredEndpoints.length > 0) {
    const alive = subs.filter((s) => !expiredEndpoints.includes(s.endpoint));
    await writeSubscriptions(alive);
  }

  return { sent, total: subs.length, configured: true };
}
