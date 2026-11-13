import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/inter';
import '@/styles/admin.scss';

export const metadata = { title: 'halfway admin', robots: { index: false, follow: false } };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" data-admin>
      <head><meta name="robots" content="noindex, nofollow" /></head>
      <body>{children}</body>
    </html>
  );
}
