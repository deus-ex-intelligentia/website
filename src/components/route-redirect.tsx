import Link from 'next/link';

export function RouteRedirect({ href, label }: { href: string; label: string }) {
  return (
    <main id="main-content" className="container journal-page">
      <meta httpEquiv="refresh" content={`0;url=${href}`} />
      <Link href={href} className="text-link">{label}</Link>
    </main>
  );
}
