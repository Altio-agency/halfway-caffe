import '@/styles/globals.scss';
import { NotFoundClient } from '@/components/NotFoundClient';

export const metadata = { title: '404 · halfway' };

// Unknown URLs end up here (404.html). The language is detected from the path on the client.
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body><NotFoundClient /></body>
    </html>
  );
}
