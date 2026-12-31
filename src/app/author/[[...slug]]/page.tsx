import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AuthorAvatar } from '@/components/author-avatar';
import { EssayList } from '@/components/essay-list';
import { RouteRedirect } from '@/components/route-redirect';
import { authorProfiles, getAuthorById } from '@/lib/authors';
import { socialImages } from '@/lib/social-image';
import { getEssaysByAuthor } from '@/lib/essays';

type Props = { params: Promise<{ slug?: string[] }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ slug: [] }, ...authorProfiles.map(({ id }) => ({ slug: [id] }))];
}

function requireAuthor(slug: string[]) {
  if (slug.length !== 1) notFound();
  const author = getAuthorById(slug[0]);
  if (!author) notFound();
  return author;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!slug?.length) return { title: 'Authors', robots: { index: false } };
  const { name, description } = requireAuthor(slug);
  return { title: name, description, openGraph: { type: 'profile', title: name, description, images: socialImages() } };
}

export default async function AuthorPage({ params }: Props) {
  const { slug } = await params;
  if (!slug?.length) return <RouteRedirect href="/authors/" label="All authors" />;
  const author = requireAuthor(slug);

  return (
    <main id="main-content" className="container author-page">
      <nav className="author-navigation" aria-label="Author navigation">
        <Link href="/authors/" className="text-link"><span aria-hidden="true">←</span> All authors</Link>
        <Link href="/essay/" className="text-link">All essays</Link>
      </nav>
      <header className="author-header">
        <AuthorAvatar picture={author.picture} size={112} />
        <div>
          <h1>{author.name}</h1>
          <p>{author.description}</p>
        </div>
      </header>
      {author.bio && author.bio.length > 0 && (
        <section className="author-bio" aria-labelledby="author-bio-title">
          <h2 id="author-bio-title">Bio</h2>
          <ul>
            {author.bio.map((item, index) => <li key={index}>{item}</li>)}
          </ul>
        </section>
      )}
      <section className="author-essays" aria-labelledby="author-essays-title">
        <h2 id="author-essays-title">Essays</h2>
        <EssayList essays={getEssaysByAuthor(author.id)} />
      </section>
    </main>
  );
}
