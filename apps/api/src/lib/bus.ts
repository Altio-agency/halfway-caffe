import type { Response } from 'express';

// In-process pub/sub for Server-Sent Events. Swap for Redis pub/sub if you ever run more than one instance.
type Client = { res: Response; topic: string; ip: string };
const clients = new Set<Client>();

const MAX_TOTAL = 2000;          // open streams for the whole server
const MAX_PER_IP = 6;            // open streams per visitor (a customer needs one; staff tablets share an IP, so admin gets more)
const MAX_PER_IP_ADMIN = 40;
const MAX_LIFETIME_MS = 2 * 60 * 60_000; // the browser reconnects by itself after this

/** Returns false (and answers 429) when the connection limits are reached. */
export function subscribe(topic: string, res: Response, ip = '', admin = false): boolean {
  const mine = [...clients].filter((c) => c.ip === ip).length;
  if (clients.size >= MAX_TOTAL || mine >= (admin ? MAX_PER_IP_ADMIN : MAX_PER_IP)) {
    res.status(429).json({ error: { code: 'too_many_streams', message: 'Too many open connections. Close other tabs and try again.' } });
    return false;
  }
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 3000\n\n');
  const c = { res, topic, ip };
  clients.add(c);
  const ping = setInterval(() => res.write(': ping\n\n'), 25_000);
  const expire = setTimeout(() => res.end(), MAX_LIFETIME_MS);
  res.on('close', () => { clearInterval(ping); clearTimeout(expire); clients.delete(c); });
  return true;
}

export function publish(topic: string, event: string, data: unknown) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const c of clients) if (c.topic === topic) c.res.write(msg);
}
export const clientCount = () => clients.size;
