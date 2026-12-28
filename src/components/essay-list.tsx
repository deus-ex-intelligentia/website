import Link from 'next/link';
import type { EssaySummary } from '@/lib/essays';

const dateFormatter = new Intl.DateTimeFormat('en', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});

export function EssayDate({ date }: { date: string }) {
  return <time dateTime={date}>{dateFormatter.format(new Date(date))}</time>;
}

export function EssayList({ essays, showAuthors = false }: { essays: EssaySummary[]; showAuthors?: boolean }) {
  if (!essays.length) return <p className="empty-state">No essays have been posted yet.</p>;

  return (
    <ul className="essay-list">
      {essays.map((essay) => (
        <li key={essay.slug}>
          <Link href={`/essay/${essay.slug}/`} className="essay-row" aria-labelledby={`title-${essay.slug}`}>
            <div className="essay-meta">
              <span className="eyebrow essay-topic">{essay.topic}</span>
              {showAuthors && essay.authorNames.length > 0 && <span className="essay-byline">{essay.authorNames.join(', ')}</span>}
              <EssayDate date={essay.date} />
            </div>
            <div className="essay-summary">
              <h3 id={`title-${essay.slug}`}>
                {essay.title}
                {essay.isDraft && <> <span className="essay-draft-label">Draft</span></>}
              </h3>
              <p>{essay.excerpt}</p>
            </div>
            <span className="essay-arrow" aria-hidden="true">↗</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
