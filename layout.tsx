import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Crystal AI v0.3.1',
  description: 'A colorful browser-first crystallography workbench with morphology, thermal ellipsoids, advanced diffraction, structure comparison, AI-guided teaching, COD, Groq AI and Supabase sharing.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
