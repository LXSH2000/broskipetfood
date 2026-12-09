import React from 'react';
import { waLink } from './BroskiHome';
import './bro-code.css';

const C = () => window.BROSKI_CONFIG || {};

function Bone() {
  return (
    <svg viewBox="0 0 100 48" fill="currentColor" aria-hidden="true" width="34" height="16">
      <path d="M27 10C15-9-7 9 7 23-7 40 17 57 28 37h43c12 20 35 2 22-14C108 8 84-9 73 10Z" />
    </svg>
  );
}

/* The Bro Code – our identity, in three rules. Uses the same layout as the old ritual section. */
export function BroCodeSection() {
  const rules = [
    {
      n: '01',
      t: 'Treat right',
      p: 'A treat is extra, not a meal. Our Bro Guide tells you how many your bro can have in a day, by his weight.',
      link: ['/bro-guide/#calculator', 'Open the treat calculator ↗']
    },
    {
      n: '02',
      t: 'Earn it together',
      p: 'A sit, a walk, a high five, a new trick. Every BROSKI is a reward for something you did together.',
      link: ['/bro-guide/#bro-week', 'See this week’s Bro Week ↗']
    },
    {
      n: '03',
      t: 'Bros show up',
      p: 'Post your bro with #MyBroski. Every Sunday the most active bros make the Top Bros board. No purchase needed.',
      link: ['/bros/', 'See the Top Bros ↗']
    }
  ];
  return (
    <section id="bro-code" className="ritual section bro-code">
      <div className="eyebrow">THE BRO CODE</div>
      <h2>Your dog isn't a pet.<br /><span className="serif">He's your bro.</span></h2>
      <div className="bro-paws" data-paws="9" />
      <p className="bro-code__lead">And bros look out for each other. So we don’t just sell biscuits. We tell you how many, when, and what to do together to earn them.</p>
      <div className="ritual-grid">
        {rules.map(r => (
          <article key={r.n}>
            <span className="ritual-icon">{r.n} <span className="bro-wag"><Bone /></span></span>
            <h3>{r.t}</h3>
            <p>{r.p}</p>
            <a className="text-link" href={r.link[0]}>{r.link[1]}</a>
          </article>
        ))}
      </div>
    </section>
  );
}

/* Bro Points + Refer-a-Bro: shows the loyalty programme that already exists. */
export function BroPointsBand() {
  return (
    <section className="bro-perks-band section" aria-labelledby="bro-perks-title">
      <div className="bro-perks-band__head">
        <div className="eyebrow">BRO PERKS</div>
        <h2 id="bro-perks-title">Every pack <span className="serif">counts.</span></h2>
      </div>
      <div className="bro-perks-band__grid">
        <article className="bro-perk bro-tilt" data-bro-reveal>
          <div className="bro-perk__big"><span data-count="1">1</span> <small>Bro Point</small></div>
          <h3>for every ₹10</h3>
          <p>Points are added to your BROSKI account when your order is delivered. Check them any time with your phone and BROSKI code.</p>
          <a className="text-link" href="/points/">Check my Bro Points →</a>
        </article>
        <article className="bro-perk bro-tilt" data-bro-reveal style={{ '--d': '.12s' }}>
          <div className="bro-perk__big"><span data-count="50">50</span> g <small>free</small></div>
          <h3>Refer a bro</h3>
          <p>Your friend gets a free 50 g taste pack with their first order when they mention your bro’s name. You get 50 Bro Points when it’s delivered.</p>
          <a
            className="text-link"
            href={waLink('Hi BROSKI! I want to refer a friend. My bro’s name: ____')}
            target="_blank"
            rel="noopener noreferrer"
          >Refer on WhatsApp →</a>
        </article>
      </div>
    </section>
  );
}

/* Top Bros strip – filled by hand from config.js (TOP_BROS) until the full board is built. */
export function TopBrosStrip() {
  const bros = (C().TOP_BROS || []).slice(0, 3);
  const week = C().TOP_BROS_WEEK || '';
  return (
    <section className="top-bros-strip section" aria-labelledby="top-bros-title">
      <div className="top-bros-strip__head">
        <div>
          <div className="eyebrow">TOP BROS{week ? ` · ${week.toUpperCase()}` : ' · THIS WEEK'}</div>
          <h2 id="top-bros-title">The bros of <span className="serif">West Delhi.</span></h2>
        </div>
        <a className="button light" href="/bros/">See the board →</a>
      </div>
      {bros.length ? (
        <ol className="top-bros-strip__list">
          {bros.map((b, i) => (
            <li key={b.name + i} className="top-bro-card bro-tilt">
              <span className="top-bro-card__rank">#{i + 1}</span>
              {b.photo ? <img src={b.photo} alt={`${b.name}, ${b.area}`} loading="lazy" width="320" height="320" /> : <div className="top-bro-card__ph" aria-hidden="true">🐶</div>}
              <div className="top-bro-card__body">
                <strong>{b.name}</strong>
                <span>{[b.breed, b.area].filter(Boolean).join(' · ')}</span>
              </div>
              {typeof b.score === 'number' && <span className="top-bro-card__score">{b.score} pts</span>}
            </li>
          ))}
        </ol>
      ) : (
        <div className="top-bros-strip__empty">
          <ol className="top-bros-strip__list top-bros-strip__ghosts" aria-label="Top Bros spots open this week">
            {['#1', '#2', '#3'].map((r, i) => (
              <li key={r} className="top-bro-card bro-tilt bro-float is-ghost">
                <span className="top-bro-card__rank">{r}</span>
                <div className="top-bro-card__ph" aria-hidden="true"><span className="bro-wag">🐶</span></div>
                <div className="top-bro-card__body">
                  <strong>{i === 0 ? 'Your bro?' : 'Open spot'}</strong>
                  <span>Week 1 · West Delhi</span>
                </div>
              </li>
            ))}
          </ol>
          <p><strong>Week 1 is open.</strong> Post your dog with <strong>#MyBroski</strong> and tag @broskipetfood, or send the photo on WhatsApp. First bros take the top spots.</p>
          <div className="top-bros-strip__cta">
            <a className="button primary" href="/bros/#join">Put my bro on the board</a>
            {C().INSTAGRAM_URL && <a className="text-link" href={C().INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">#MyBroski on Instagram ↗</a>}
          </div>
        </div>
      )}
    </section>
  );
}
