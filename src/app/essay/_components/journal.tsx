import type { Metadata } from 'next';
import Link from 'next/link';
import { getEssaySummaries } from '@/lib/essays';
import { FilteredEssayList } from './filtered-essay-list';

const description = '인공지능 콘텐츠의 범람 속 인간이 빚어낸 글 저장소';

export const journalMetadata: Metadata = { title: 'Articles', description };

export function Journal() {
  return (
    <main id="main-content" className="container journal-page">
      <header className="page-intro">
        <Link href="/" className="text-link index-home-link"><span aria-hidden="true">←</span> Home</Link>
        <div className="index-heading">
          <h1 className="index-title">Articles</h1>
          <Link href="/authors/" className="text-link">Authors</Link>
        </div>
        <p>{description}</p>
      </header>
      <FilteredEssayList essays={getEssaySummaries()} />
    </main>
  );
}
