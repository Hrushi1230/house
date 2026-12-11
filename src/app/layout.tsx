import type { Metadata } from 'next';
import { Cormorant_Garamond, JetBrains_Mono, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { TopNav } from '@/components/navigation/TopNav';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '600', '700'],
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  variable: '--font-serif',
  weight: ['500', '600', '700'],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'Atelier 30×37 | Architectural Elevation & Construction Research Studio',
  description:
    'Interactive Next.js architectural showcase & construction research platform for a 30x37 ft west-facing residence across 9 elevation styles, 21°N solar simulation, A3 drawings, and 1:100 STL fabrication.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${cormorant.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#0b0d10] text-[#f5f2eb] selection:bg-[#c9a45c]/30 selection:text-white">
        <TopNav />
        {children}
      </body>
    </html>
  );
}
