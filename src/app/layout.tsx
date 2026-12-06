import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import {
  Inter,
  JetBrains_Mono,
  Noto_Sans_Devanagari,
  Noto_Sans_JP,
  Plus_Jakarta_Sans,
} from 'next/font/google';
import './globals.css';
import { ThemeHydrator } from '@/components/shared/ThemeHydrator';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '600', '700', '800'],
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  variable: '--font-devanagari',
  weight: ['400', '500', '600', '700'],
});

const notoJP = Noto_Sans_JP({
  subsets: ['latin'],
  variable: '--font-jp',
  weight: ['400', '500', '600', '700'],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Smart Office — AI-Native Word, Excel & PowerPoint Suite',
  description:
    'Modern Word, Excel & PowerPoint workspace with studio-grade design themes, multi-language support, and Office AI.',
  icons: {
    icon: '/smart-office-icon.svg',
  },
};

const HAS_CLERK = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith('pk_')
);

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const shell = (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${plusJakarta.variable} ${inter.variable} ${notoDevanagari.variable} ${notoJP.variable} ${jetbrainsMono.variable} font-sans min-h-screen antialiased`}
      >
        <ThemeHydrator />
        {children}
      </body>
    </html>
  );

  return HAS_CLERK ? <ClerkProvider afterSignOutUrl="/">{shell}</ClerkProvider> : shell;
}
