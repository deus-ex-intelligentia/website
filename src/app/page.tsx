import Link from 'next/link';
import { EssayList } from '@/components/essay-list';
import { getEssaySummaries } from '@/lib/essays';
import { organization } from '@/lib/organization';

export default function Home() {
  const latest = getEssaySummaries().slice(0, 3);

  return (
    <main id="main-content" className="home">
      <section className="container hero" aria-labelledby="home-title">
        <h1 id="home-title">{organization.name}</h1>
        <p className="hero-intro">{organization.introduction}</p>
      </section>

      <section id="mission" className="container mission-grid" aria-labelledby="mission-title">
        <div>
          <h2 id="mission-title">Our mission</h2>
          <p>{organization.mission}</p>
        </div>
        <section aria-labelledby="fit-title">
          <h3 id="fit-title" lang="ko">인재상</h3>
          <ul>
            {organization.fit.map((item, index) => <li key={index}>{item}</li>)}
          </ul>
          <p className="fit-summary" lang="ko">한 마디로 <b>높은 체급</b></p>
        </section>
        <div>
          <h3>Rules</h3>
          <ol>
            {organization.rules.map((rule) => <li key={rule}>{rule}</li>)}
          </ol>
        </div>
      </section>

      <div className="container latest">
        <section aria-labelledby="latest-title">
          <div className="latest-heading">
            <h2 id="latest-title">Articles</h2>
            <Link href="/essay/" className="text-link" lang="ko">탐색</Link>
          </div>
          <EssayList essays={latest} />
        </section>
        <Link href="/meetings/" className="text-link meetings-link">
          <span>[<span className="bracketed-link-text">meetings</span>]</span>
        </Link>
      </div>
    </main>
  );
}
