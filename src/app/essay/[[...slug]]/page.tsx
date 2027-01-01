import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Markdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import 'katex/dist/katex.min.css';
import { AuthorAvatar } from '@/components/author-avatar';
import { EssayDate } from '@/components/essay-list';
import { RouteRedirect } from '@/components/route-redirect';
import { authorProfiles, getAuthorById } from '@/lib/authors';
import { getEssayBySlug, getEssaySummaries } from '@/lib/essays';
import { socialImages } from '@/lib/social-image';
import { Journal, journalMetadata } from '../_components/journal';
import { MarkdownParagraph } from '../_components/markdown-paragraph';
import { remarkImageWidth } from '../_components/remark-image-width';
import { remarkTextColor } from '../_components/remark-text-color';

type Props = { params: Promise<{ slug?: string[] }> };

export function generateStaticParams() {
  return [
    { slug: [] },
    ...getEssaySummaries().map(({ slug }) => ({ slug: [slug] })),
    ...authorProfiles.map(({ id }) => ({ slug: ['authors', id] })),
  ];
}

function legacyAuthor(slug: string[]) {
  return slug.length === 2 && slug[0] === 'authors' ? getAuthorById(slug[1]) : undefined;
}

function requireEssay(slug: string[]) {
  if (slug.length !== 1) notFound();
  const essay = getEssayBySlug(slug[0]);
  if (!essay) notFound();
  return essay;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!slug?.length) return journalMetadata;
  const author = legacyAuthor(slug);
  if (author) return { title: author.name, robots: { index: false } };
  const essay = requireEssay(slug);

  return {
    title: essay.title,
    description: essay.excerpt,
    openGraph: {
      type: 'article',
      title: essay.title,
      description: essay.excerpt,
      publishedTime: essay.date,
      authors: essay.authors.map(({ name }) => name),
      section: essay.topic,
      images: socialImages(essay.ogImage),
    },
  };
}

export default async function EssayRoute({ params }: Props) {
  const { slug } = await params;
  if (!slug?.length) return <Journal />;
  const author = legacyAuthor(slug);
  if (author) return <RouteRedirect href={`/author/${author.id}/`} label="Author profile" />;
  const essay = requireEssay(slug);

  return (
    <main id="main-content" className="container article-page">
      <Link href="/essay/" className="text-link"><span aria-hidden="true">←</span> All essays</Link>
      <article>
        <header className="article-header">
          <p className="eyebrow essay-topic">{essay.topic}</p>
          <h1>
            {essay.title}
            {essay.isDraft && <> <span className="essay-draft-label">Draft</span></>}
          </h1>
          <p className="article-excerpt">{essay.excerpt}</p>
          <div className="article-meta">
            {essay.authors.length > 0 && (
              <ul className="article-authors" role="list" aria-label="Authors">
                {essay.authors.map(({ name, id, picture }, index) => {
                  const author = (
                    <>
                      <AuthorAvatar picture={picture} size={32} />
                      <span className="article-author-name">{name}</span>
                    </>
                  );

                  return (
                    <li key={index}>
                      {id ? <Link className="article-author" href={`/author/${id}/`}>{author}</Link>
                        : <span className="article-author">{author}</span>}
                    </li>
                  );
                })}
              </ul>
            )}
            <EssayDate date={essay.date} />
          </div>
        </header>
        <div className="markdown">
          <Markdown
            components={{ p: MarkdownParagraph }}
            remarkPlugins={[remarkGfm, remarkMath, remarkImageWidth, remarkTextColor]}
            rehypePlugins={[rehypeKatex]}
            remarkRehypeOptions={{ footnoteLabelProperties: { className: ['visually-hidden'] } }}
            skipHtml
          >
            {essay.markdown}
          </Markdown>
        </div>
      </article>
    </main>
  );
}
