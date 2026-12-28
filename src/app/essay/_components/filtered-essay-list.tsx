'use client';

import { useState } from 'react';
import { EssayList } from '@/components/essay-list';
import type { EssaySummary } from '@/lib/essays';

export function FilteredEssayList({ essays }: { essays: EssaySummary[] }) {
  const [topic, setTopic] = useState<string | null>(null);
  const topics = Array.from(new Set(essays.map((essay) => essay.topic))).sort((a, b) => a.localeCompare(b));
  const visibleEssays = topic === null ? essays : essays.filter((essay) => essay.topic === topic);

  return (
    <section aria-labelledby="essays-heading">
      <h2 id="essays-heading" className="visually-hidden">Essays</h2>
      {topics.length > 1 && (
        <div className="topic-filters" role="group" aria-label="Filter essays by topic">
          {[null, ...topics].map((option) => (
            <button key={option ?? ''} type="button" aria-pressed={topic === option} onClick={() => setTopic(option)}>
              {option ?? 'All topics'}
            </button>
          ))}
        </div>
      )}
      <p className="visually-hidden" role="status">{visibleEssays.length} {visibleEssays.length === 1 ? 'essay' : 'essays'}</p>
      <EssayList essays={visibleEssays} showAuthors />
    </section>
  );
}
