import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="main-content" className="container journal-page">
      <header className="page-intro">
        <h1>Page not found</h1>
      </header>
      <Link href="/essay/" className="text-link">Browse the journal <span aria-hidden="true">↗</span></Link>
    </main>
  );
}
