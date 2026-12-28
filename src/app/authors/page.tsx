import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthorAvatar } from '@/components/author-avatar';
import { authorProfiles } from '@/lib/authors';
import { getEssaysByAuthor } from '@/lib/essays';

export const metadata: Metadata = {
  title: 'Authors',
  description: 'Authors who contribute to the Deus Ex Intelligentia journal.',
};

export default function AuthorsPage() {
  return (
    <main id="main-content" className="container author-directory">
      <header className="page-intro">
        <Link href="/essay/" className="text-link"><span aria-hidden="true">←</span> All essays</Link>
        <h1 className="index-title">Authors</h1>
      </header>
      {authorProfiles.length ? (
        <ul className="author-grid" role="list">
          {authorProfiles.map(({ id, name, picture, description }) => {
            const essayCount = getEssaysByAuthor(id).length;
            const descriptionId = `author-${id}-description`;
            const countId = `author-${id}-count`;

            return (
              <li key={id}>
                <Link
                  className="author-card"
                  href={`/author/${id}/`}
                  aria-label={name}
                  aria-describedby={`${descriptionId} ${countId}`}
                >
                  <AuthorAvatar picture={picture} size={56} />
                  <div className="author-card-text">
                    <span>{name}</span>
                    <p id={descriptionId} className="author-card-description">{description}</p>
                    <p id={countId} className="author-card-count">{essayCount} {essayCount === 1 ? 'essay' : 'essays'}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="empty-state">No authors are listed yet.</p>
      )}
    </main>
  );
}
