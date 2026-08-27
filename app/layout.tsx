import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Crystal AI v0.1.1',
  description: 'A browser-first crystallography workbench with optional AI and Supabase persistence.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
