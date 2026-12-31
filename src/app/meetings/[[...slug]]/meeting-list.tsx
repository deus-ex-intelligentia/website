'use client';

import { useState } from 'react';
import Link from 'next/link';
import { EssayDate } from '@/components/essay-list';
import type { MeetingSummary } from '@/lib/meetings';

export function MeetingList({ meetings }: { meetings: MeetingSummary[] }) {
  const [grid, setGrid] = useState(true);

  return (
    <>
      <header className="page-intro">
        <Link href="/" className="text-link index-home-link"><span aria-hidden="true">←</span> Home</Link>
        <div className="index-heading">
          <h1 className="index-title">Past meetings</h1>
          <fieldset className="meeting-view-switch" aria-label="Meeting view">
            <label>
              <input className="visually-hidden" type="radio" name="meeting-view" value="list" checked={!grid} onChange={() => setGrid(false)} />
              <span>List</span>
            </label>
            <label>
              <input className="visually-hidden" type="radio" name="meeting-view" value="grid" checked={grid} onChange={() => setGrid(true)} />
              <span>Grid</span>
            </label>
          </fieldset>
        </div>
      </header>
      {meetings.length === 0 ? <p className="empty-state">No past meetings have been posted yet.</p> : (
        <ul className={grid ? 'meeting-grid' : 'essay-list'}>
          {meetings.map(({ slug, title, date, excerpt, thumbnail, isDraft }) => (
            <li key={slug}>
              <Link href={`/meetings/${slug}/`} className={grid ? 'meeting-card' : 'essay-row'}>
                {grid && thumbnail && (
                  <img className="meeting-thumbnail" src={thumbnail.src} alt={thumbnail.alt} loading="lazy" />
                )}
                <div className="essay-meta"><EssayDate date={date} /></div>
                <div className="essay-summary">
                  <h3>{title}{isDraft && <> <span className="essay-draft-label">Draft</span></>}</h3>
                  <p>{excerpt}</p>
                </div>
                {!grid && <span className="essay-arrow" aria-hidden="true">↗</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
