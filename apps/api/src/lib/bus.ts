import type { Response } from 'express';

// In-process pub/sub for Server-Sent Events. Swap for Redis pub/sub if you ever run more than one instance.
type Client = { res: Response; topic: string };
const clients = new Set<Client>();

export function subscribe(topic: string, res: Response) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 3000\n\n');
  const c = { res, topic };
  clients.add(c);
  const ping = setInterval(() => res.write(': ping\n\n'), 25_000);
  res.on('close', () => { clearInterval(ping); clients.delete(c); });
}

export function publish(topic: string, event: string, data: unknown) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const c of clients) if (c.topic === topic) c.res.write(msg);
}
export const clientCount = () => clients.size;
