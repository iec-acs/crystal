import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Crystal AI v0.2.0',
  description: 'A browser-first crystallography workbench with COD search, reciprocal space, comparisons, literature retrieval, optional Groq AI and Supabase sharing.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
