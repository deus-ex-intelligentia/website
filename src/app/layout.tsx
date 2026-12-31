import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Analytics } from '@vercel/analytics/next';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './globals.css';
import { ThemeToggle } from '@/components/theme-toggle';
import { organization } from '@/lib/organization';
import { socialImages } from '@/lib/social-image';

const themeStorageKey = 'dei-theme';
const restoreTheme = `try {
  if (localStorage.getItem(${JSON.stringify(themeStorageKey)}) === 'dark') {
    document.documentElement.dataset.theme = 'dark';
  }
} catch {}`;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')),
  title: { default: organization.name, template: `%s | ${organization.name}` },
  description: organization.description,
  openGraph: { title: organization.name, description: organization.description, images: socialImages() },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: restoreTheme }} />
      </head>
      <body>
        <ThemeToggle storageKey={themeStorageKey} />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
