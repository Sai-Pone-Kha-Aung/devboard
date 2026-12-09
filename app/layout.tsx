import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Noto_Sans_Myanmar } from 'next/font/google';
import type { ReactElement, ReactNode } from 'react';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const notoSansMyanmar = Noto_Sans_Myanmar({
  subsets: ['myanmar'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-myanmar',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'DevBoard — Interactive Canvas Presentation & Annotation Board',
  description:
    'Local-first interactive HTML & Markdown presentation canvas with live pen annotation tools.',
  icons: {
    icon: [
      {
        url: '/DevBoard%20favicon.svg',
        type: 'image/svg+xml',
      },
    ],
    shortcut: '/DevBoard%20favicon.svg',
  },
};

interface RootLayoutProps {
  readonly children: ReactNode;
}

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('devboard-theme');if(t==='dark'){document.documentElement.dataset.theme='dark';}}catch(e){}})();`;

export default function RootLayout({ children }: RootLayoutProps): ReactElement {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${notoSansMyanmar.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="bg-canvas text-ink antialiased">{children}</body>
    </html>
  );
}
