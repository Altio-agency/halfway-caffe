export const metadata = { title: 'halfway', robots: { index: false } };

export default function RootRedirectLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#f5f0e8', fontFamily: 'system-ui, sans-serif' }}>{children}</body>
    </html>
  );
}
