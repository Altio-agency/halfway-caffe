export const metadata = {
  title: 'halfway · specialty coffee and sandwiches, Tangier',
  description: 'Choose your language: English, Français or العربية.',
  robots: { index: false, follow: true },
  alternates: { canonical: '/en/', languages: { en: '/en/', fr: '/fr/', ar: '/ar/', 'x-default': '/en/' } },
};

export default function RootRedirectLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#f5f0e8', fontFamily: 'system-ui, sans-serif' }}>{children}</body>
    </html>
  );
}
