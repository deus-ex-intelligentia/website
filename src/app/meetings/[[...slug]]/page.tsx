import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AuthorAvatar } from '@/components/author-avatar';
import { EssayDate } from '@/components/essay-list';
import { getMeetings, getMeetingSummaries } from '@/lib/meetings';
import { socialImages } from '@/lib/social-image';
import { MarkdownParagraph } from '@/app/essay/_components/markdown-paragraph';
import { remarkImageWidth } from '@/app/essay/_components/remark-image-width';
import { MeetingList } from './meeting-list';
import { getMeetingContents, MeetingContents } from './meeting-contents';
import { remarkAgenda } from './remark-agenda';

type Props = { params: Promise<{ slug?: string[] }> };

export function generateStaticParams() {
  return [{ slug: [] }, ...getMeetings().map(({ slug }) => ({ slug: [slug] }))];
}

function requireMeeting(slug: string[]) {
  const meeting = slug.length === 1 && getMeetings().find((item) => item.slug === slug[0]);
  if (!meeting) notFound();
  return meeting;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!slug?.length) return { title: 'Meetings' };
  const { title, excerpt, date, ogImage } = requireMeeting(slug);
  return {
    title,
    description: excerpt,
    openGraph: { type: 'article', title, description: excerpt, publishedTime: date, images: socialImages(ogImage) },
  };
}

export default async function Meetings({ params }: Props) {
  const { slug } = await params;
  if (slug?.length) {
    const meeting = requireMeeting(slug);
    const { entries, remarkMeetingAnchors } = getMeetingContents(meeting.body);
    return (
      <main id="main-content" className="container article-page">
        <Link href="/meetings/" className="text-link">← All meetings</Link>
        <article>
          <header className="article-header">
            <h1>{meeting.title}{meeting.isDraft && <> <span className="essay-draft-label">Draft</span></>}</h1>
            <p className="article-excerpt">{meeting.excerpt}</p>
            <div className="article-meta">
              <EssayDate date={meeting.date} />
              {meeting.participants.length > 0 && (
                <div className="meeting-participants">
                  <ul className="article-authors" aria-label="Participants">
                    {meeting.participants.map(({ id, name, picture }) => (
                      <li key={id}>
                        <Link className="article-author" href={`/author/${id}/`}>
                          <AuthorAvatar picture={picture} size={32} />
                          <span className="article-author-name">{name}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </header>
          <MeetingContents entries={entries} />
          <div className="markdown">
            <Markdown remarkPlugins={[remarkGfm, remarkImageWidth, remarkMeetingAnchors, remarkAgenda]} components={{ p: MarkdownParagraph }} skipHtml>
              {meeting.body}
            </Markdown>
            {meeting.images.length > 0 && (
              <div className="article-images">
                {meeting.images.map(({ src, alt, caption }, index) => (
                  <figure key={index}>
                    <img src={src} alt={alt} loading="lazy" />
                    {caption && <figcaption>{caption}</figcaption>}
                  </figure>
                ))}
              </div>
            )}
          </div>
        </article>
      </main>
    );
  }

  return (
    <main id="main-content" className="container journal-page">
      <MeetingList meetings={getMeetingSummaries()} />
    </main>
  );
}
