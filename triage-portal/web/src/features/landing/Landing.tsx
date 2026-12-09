import React, { useEffect, useState } from 'react';
import { publicApi } from '../../api';
import { PublicOverview } from '../../types';
import { Brand } from '../../components/Logo';
import { Arrow, Check, Loop, MoonDrawing } from '../../components/Hand';
import { scoreLocally, SEVERITY_POINTS } from '../triage/triageShared';

interface Props {
  go: (path: string) => void;
}

// One moment: the tag is filled in, then stamped, then the points are circled.
const TriageTag: React.FC = () => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [phase, setPhase] = useState(reduce ? 3 : 0);
  useEffect(() => {
    if (reduce) return;
    const ts = [1000, 1700, 2500].map((ms, i) => window.setTimeout(() => setPhase(i + 1), ms));
    return () => ts.forEach(window.clearTimeout);
  }, [reduce]);

  return (
    <div className="tagwrap" role="img" aria-label="An example paper triage tag for a critical report, stamped Resolved with 100 points awarded">
      <svg className="string" viewBox="0 0 120 70" aria-hidden="true">
        <path d="M30 70 C 28 40, 6 30, 14 12 C 22 -2, 52 6, 44 26 C 40 38, 36 52, 32 62" fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" filter="url(#wob)" />
      </svg>
      <div className="tag">
        <span className="hole" />
        <div className="band">
          <b>Critical</b>
          <small>Example tag</small>
        </div>
        <div className="body">
          <h3>SQL injection in leads search allows full database read</h3>
          <div className="field"><span>Asset</span><b>/api/v1/leads</b></div>
          <div className="field"><span>Filed by</span><b>a student</b></div>
          <div className="field"><span>Claimed</span><b>Critical</b></div>
          <div className="field"><span>Analyst rated</span><span className="pen">critical, agreed</span></div>
          <div className="field"><span>Quality</span><b>6 of 6 checks</b></div>
          <div className={`stamp ${phase >= 1 ? 'on' : ''}`}>Resolved</div>
          <div className="award">
            +100 points
            <Loop on={phase >= 2} />
          </div>
        </div>
      </div>
      <div className={`note ${phase >= 3 ? 'on' : ''}`}>
        reproduced it on their own machine
        <Arrow />
      </div>
    </div>
  );
};

const TAGS = [
  { key: 'critical', name: 'Critical', color: 'var(--crit)', text: 'Code execution, full data exposure, a login bypass.' },
  { key: 'high', name: 'High', color: 'var(--high)', text: 'Privilege escalation, access across accounts.' },
  { key: 'medium', name: 'Medium', color: 'var(--med)', text: 'Stored XSS, missing checks with limited reach.' },
  { key: 'low', name: 'Low', color: 'var(--low)', text: 'Weak defaults that need another flaw to matter.' },
  { key: 'informative', name: 'Informative', color: 'var(--info)', text: 'True, but no direct security impact.' },
] as const;

const STEPS: [string, string][] = [
  ['Write it up', 'Title, description, steps to reproduce, impact and a suggested fix. A checklist scores your draft while you type, so you can see what is missing before you send it.'],
  ['Send it in', 'The report joins the queue as Submitted. Until someone picks it up you can still edit it and answer questions.'],
  ['An analyst triages it', 'They follow your steps, decide the real severity, and mark it resolved, informative, duplicate or not applicable. If they cannot reproduce it, it comes back with a question.'],
  ['Collect the points', 'Accepted reports score at the severity the analyst chose, not the one you claimed. The standings update straight away.'],
];

const LOCKED: [string, string][] = [
  ['A signed login on every call', 'Your role comes from the server’s record of you, never from anything the browser sends.'],
  ['Your reports are yours', 'Every read and write checks ownership. Other students’ reports are invisible to you.'],
  ['No smuggled fields', 'Only listed fields are saved, so nobody can send their own points or status.'],
  ['Text stays text', 'Objects and arrays are refused wherever a string is expected.'],
  ['Output is escaped', 'HTML in a report is neutralised before it is stored, so it can’t run as script.'],
  ['Strict checks first', 'Type, length, allowed values and URL scheme are verified before anything is saved.'],
  ['Limits on volume', 'A global limit, a tighter per-key limit and a daily quota for each user.'],
  ['Controlled status changes', 'You can’t approve your own report or talk your severity up.'],
  ['A record of every decision', 'Analyst actions are logged with who, what and when.'],
  ['Analyst notes stay private', 'Internal notes are never sent to the person who filed the report.'],
  ['Errors say little', 'A stable code and a short message. No stack traces, no internals.'],
  ['IDs you can’t guess', 'Random identifiers, so reports can’t be counted or walked through.'],
];

export const Landing: React.FC<Props> = ({ go }) => {
  const [ov, setOv] = useState<PublicOverview | null>(null);
  useEffect(() => {
    publicApi.overview().then((r) => r.success && r.data && setOv(r.data));
  }, []);

  const q = scoreLocally({
    title: 'SQL injection in leads search allows full database read',
    description: 'The search term is added straight into a SQL query, so a crafted value changes what the query returns.',
    steps: '1. Log in as any student\n2. Request /leads?search=zzz%27%20OR%201=1%20--\n3. Every lead comes back instead of none.',
    impact: 'Any logged-in user can read whole tables, including the password column for every account.',
    remediation: 'Use parameterised queries and never build SQL out of request values.',
    assetUrl: 'https://lab.example/api/v1/leads',
  });

  return (
    <div>
      <header className="top">
        <div className="wrap">
          <Brand />
          <nav aria-label="Sections">
            <a href="#how">How it works</a>
            <a href="#quality">Report quality</a>
            <a href="#severity">Severity</a>
            <a href="#standings">Standings</a>
            <a href="#locked">Security</a>
          </nav>
          <div className="acts">
            <button className="link" onClick={() => go('/login')}>Sign in</button>
            <button className="btn solid sm" onClick={() => go('/signup')}>File a report</button>
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="wrap">
          <div>
            <h1>Report what you found. Get a real verdict.</h1>
            <p className="lead">
              Blue Moon is where students file vulnerability reports against the Okami lab. An analyst reproduces each
              one, rates how serious it is and scores you for it, the way a real bug bounty program does.
            </p>
            <div className="acts">
              <button className="btn solid" onClick={() => go('/signup')}>File your first report</button>
              <a className="link" href="#how">How triage works</a>
            </div>
            <p className="tally">
              {ov ? (
                <>
                  So far <b>{ov.totalReports}</b> reports have been filed by <b>{ov.researchers}</b> researchers, and{' '}
                  <b>{ov.pointsAwarded}</b> points have been awarded.
                </>
              ) : (
                'Reports are rated by a human analyst, not a script.'
              )}
            </p>
          </div>
          <TriageTag />
        </div>
      </section>

      <section className="part" id="how">
        <div className="wrap">
          <div className="side">
            <h2>From finding to score</h2>
            <p>The steps mirror a live program, so the habits carry over.</p>
          </div>
          <ol className="ledger">
            {STEPS.map(([t, d], i) => (
              <li key={t}>
                <span className="n">{i + 1}</span>
                <div><h3>{t}</h3><p>{d}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="part" id="quality">
        <div className="wrap">
          <div className="side">
            <h2>A clear report moves first</h2>
            <p>Six checks run on every draft. A report that passes all six is the easiest to reproduce. A weak one comes back as Needs more info.</p>
            <button className="btn" onClick={() => go('/signup')}>Start a report</button>
          </div>
          <div className="sheet">
            <h3>Report quality</h3>
            <div style={{ color: 'var(--ink2)', fontSize: '.9rem' }}>{q.passed} of {q.total} checks passed</div>
            <div className="score">{q.passed}/{q.total}<Loop color="var(--red)" /></div>
            <ul className="checks">
              {q.checks.map((c) => (
                <li key={c.key}><Check size={20} />{c.label}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="part" id="severity">
        <div className="wrap">
          <div className="side">
            <h2>Points follow impact</h2>
            <p>On a triage tag, the deeper the red, the more serious the finding. The analyst sets the rated severity. Claiming a higher one earns nothing.</p>
          </div>
          <div className="tags">
            {TAGS.map((t) => (
              <div className="stag" key={t.key}>
                <div className="strip" style={{ background: t.color }} />
                <h3>{t.name}</h3>
                <div className="pts">{SEVERITY_POINTS[t.key]} pts</div>
                <p>{t.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="part" id="standings">
        <div className="wrap">
          <div className="side">
            <h2>Standings</h2>
            <p>Only accepted reports count. Names are shortened so the list isn’t a way to contact anyone.</p>
            <button className="btn" onClick={() => go('/signup')}>Join the standings</button>
          </div>
          <div>
            {ov && ov.top.length > 0 ? (
              <table className="table">
                <thead><tr><th>Rank</th><th>Researcher</th><th className="r">Accepted</th><th className="r">Points</th></tr></thead>
                <tbody>
                  {ov.top.map((t) => (
                    <tr key={t.rank}>
                      <td className="rank">{t.rank}</td>
                      <td className="nm">{t.handle}</td>
                      <td className="r">{t.accepted}</td>
                      <td className="r"><b>{t.points}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty">Nothing accepted yet. The first resolved report takes rank 1.</div>
            )}
          </div>
        </div>
      </section>

      <section className="part" id="locked">
        <div className="wrap">
          <div className="side">
            <h2>The one part of the lab that isn’t vulnerable</h2>
            <p>You attack the CRM because it is broken on purpose. This site is not, so you can read how a careful service treats untrusted input.</p>
          </div>
          <dl className="defs">
            {LOCKED.map(([t, d]) => (
              <div key={t}><dt>{t}</dt><dd>{d}</dd></div>
            ))}
          </dl>
        </div>
      </section>

      <section className="closing">
        <div className="wrap">
          <div>
            <h2>Found something? Write it up.</h2>
            <p>Make an account with just a username and file your first report in a few minutes.</p>
            <div className="acts">
              <button className="btn paper" onClick={() => go('/signup')}>Create an account</button>
              <button className="link" onClick={() => go('/login')}>Sign in</button>
            </div>
          </div>
          <MoonDrawing className="moon" />
        </div>
      </section>

      <footer className="foot">
        <div className="wrap">
          <span>Blue Moon crowd triage. An educational lab: only test the Okami lab you were given.</span>
          <span>Set in Young Serif and Public Sans.</span>
        </div>
      </footer>
    </div>
  );
};
