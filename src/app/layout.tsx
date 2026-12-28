import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './globals.css';
import { ThemeToggle } from '@/components/theme-toggle';
import { organization } from '@/lib/organization';

const themeStorageKey = 'dei-theme';
const restoreTheme = `try {
  if (localStorage.getItem(${JSON.stringify(themeStorageKey)}) === 'dark') {
    document.documentElement.dataset.theme = 'dark';
  }
} catch {}`;

export const metadata: Metadata = {
  title: { default: organization.name, template: `%s | ${organization.name}` },
  description: organization.description,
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
      </body>
    </html>
  );
}
