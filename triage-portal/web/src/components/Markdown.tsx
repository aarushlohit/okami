import React, { useEffect, useState } from 'react';
import { getToken } from '../api';

// A small, safe Markdown renderer.
//  - Output is React elements only: no raw HTML, no dangerouslySetInnerHTML.
//  - The server stores text with HTML escaped, so entities are decoded here once
//    and React escapes them again on render.
//  - Links must be http(s). Images must be this site's own attachments.

const decode = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

const ATTACH_PATH = /^\/api\/v1\/triage\/attachments\/att_[a-z0-9]{16,40}$/;

// Loads a private attachment with the session token and shows it.
export const AuthImage: React.FC<{ src: string; alt: string }> = ({ src, alt }) => {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let revoked: string | null = null;
    let cancelled = false;
    const token = getToken();
    fetch(src, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error('not ok'))))
      .then((b) => {
        if (cancelled) return;
        revoked = URL.createObjectURL(b);
        setUrl(revoked);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [src]);

  if (failed) return <span style={{ color: '#a8404f', fontStyle: 'italic' }}>[image unavailable]</span>;
  if (!url) return <span style={{ color: '#a8404f' }}>Loading image…</span>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      <img src={url} alt={alt} style={{ maxWidth: '100%', maxHeight: 480, border: '1px solid #f1cfd3', borderRadius: 3, display: 'block' }} />
    </a>
  );
};

function safeHref(raw: string): string | null {
  try {
    const u = new URL(decode(raw));
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

type Rule = { re: RegExp; render: (m: RegExpExecArray, key: string) => React.ReactNode };

const codeStyle: React.CSSProperties = {
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
  fontSize: '0.88em',
  background: '#fdeef0',
  border: '1px solid #f1cfd3',
  borderRadius: 3,
  padding: '0.05em 0.35em',
};

const RULES: Rule[] = [
  { re: /`([^`\n]+)`/, render: (m, k) => <code key={k} style={codeStyle}>{decode(m[1])}</code> },
  {
    re: /!\[([^\]]*)\]\(([^)\s]+)\)/,
    render: (m, k) => {
      const src = decode(m[2]);
      return ATTACH_PATH.test(src) ? (
        <span key={k} style={{ display: 'block', margin: '0.6rem 0' }}><AuthImage src={src} alt={decode(m[1]) || 'screenshot'} /></span>
      ) : (
        <span key={k} style={{ color: '#a8404f', fontStyle: 'italic' }}>[external image not shown: {decode(m[1]) || 'image'}]</span>
      );
    },
  },
  {
    re: /\[([^\]]+)\]\(([^)\s]+)\)/,
    render: (m, k) => {
      const href = safeHref(m[2]);
      return href ? (
        <a key={k} href={href} target="_blank" rel="noopener noreferrer nofollow" style={{ color: '#c8102e', fontWeight: 600 }}>{inline(m[1], k)}</a>
      ) : (
        <span key={k}>{inline(m[1], k)}</span>
      );
    },
  },
  { re: /\*\*(?!\s)([^*]+?)(?<!\s)\*\*/, render: (m, k) => <strong key={k}>{inline(m[1], k)}</strong> },
  { re: /(?<![A-Za-z0-9_])__(?!\s)([^_]+?)(?<!\s)__(?![A-Za-z0-9_])/, render: (m, k) => <strong key={k}>{inline(m[1], k)}</strong> },
  { re: /~~([^~]+?)~~/, render: (m, k) => <del key={k}>{inline(m[1], k)}</del> },
  { re: /\*(?![\s*])([^*\n]+?)(?<![\s*])\*/, render: (m, k) => <em key={k}>{inline(m[1], k)}</em> },
  { re: /(?<![A-Za-z0-9_])_(?![\s_])([^_\n]+?)(?<![\s_])_(?![A-Za-z0-9_])/, render: (m, k) => <em key={k}>{inline(m[1], k)}</em> },
];

function inline(text: string, keyBase: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let rest = text;
  let i = 0;
  while (rest.length) {
    let best: { rule: Rule; m: RegExpExecArray } | null = null;
    for (const rule of RULES) {
      const m = rule.re.exec(rest);
      if (m && (!best || m.index < best.m.index)) best = { rule, m };
    }
    if (!best) {
      out.push(decode(rest));
      break;
    }
    if (best.m.index > 0) out.push(decode(rest.slice(0, best.m.index)));
    out.push(best.rule.render(best.m, `${keyBase}-${i++}`));
    rest = rest.slice(best.m.index + best.m[0].length);
  }
  return out;
}

export const Markdown: React.FC<{ text: string }> = ({ text }) => {
  const lines = (text || '').replace(/\r\n?/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let n = 0;
  const key = () => `b${n++}`;

  while (i < lines.length) {
    const line = lines[i];

    if (/^\s*$/.test(line)) { i++; continue; }

    // fenced code
    if (/^```\s*[A-Za-z0-9_+-]*\s*$/.test(line)) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) code.push(lines[i++]);
      i++;
      blocks.push(
        <pre key={key()} style={{ ...codeStyle, display: 'block', padding: '0.8rem 1rem', overflowX: 'auto', whiteSpace: 'pre', lineHeight: 1.5, margin: '0.7rem 0' }}>
          <code>{decode(code.join('\n'))}</code>
        </pre>,
      );
      continue;
    }

    // heading
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      const sizes = ['1.5rem', '1.3rem', '1.15rem', '1.05rem', '1rem', '0.95rem'];
      const k = key();
      blocks.push(
        React.createElement(
          `h${Math.min(level + 1, 6)}`,
          { key: k, style: { fontSize: sizes[level - 1], margin: '1rem 0 0.4rem', lineHeight: 1.25 } },
          inline(h[2], k),
        ),
      );
      i++;
      continue;
    }

    // rule
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      blocks.push(<hr key={key()} style={{ border: 0, borderTop: '1px solid #f1cfd3', margin: '1rem 0' }} />);
      i++;
      continue;
    }

    // blockquote
    if (/^>\s?/.test(line)) {
      const q: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, ''));
      const k = key();
      blocks.push(
        <blockquote key={k} style={{ margin: '0.7rem 0', padding: '0.2rem 0 0.2rem 1rem', borderLeft: '4px solid #c8102e', color: '#a8404f' }}>
          {inline(q.join(' '), k)}
        </blockquote>,
      );
      continue;
    }

    // lists
    const ul = /^\s*[-*+]\s+(.*)$/;
    const ol = /^\s*\d+[.)]\s+(.*)$/;
    if (ul.test(line) || ol.test(line)) {
      const ordered = ol.test(line);
      const re = ordered ? ol : ul;
      const items: string[] = [];
      while (i < lines.length && re.test(lines[i])) items.push(lines[i++].replace(re, '$1'));
      const k = key();
      const kids = items.map((it, j) => <li key={`${k}-${j}`} style={{ margin: '0.15rem 0' }}>{inline(it, `${k}-${j}`)}</li>);
      blocks.push(
        ordered ? (
          <ol key={k} style={{ margin: '0.5rem 0', paddingLeft: '1.5rem' }}>{kids}</ol>
        ) : (
          <ul key={k} style={{ margin: '0.5rem 0', paddingLeft: '1.5rem' }}>{kids}</ul>
        ),
      );
      continue;
    }

    // paragraph (a line break stays a line break)
    const para: string[] = [];
    while (
      i < lines.length &&
      !/^\s*$/.test(lines[i]) &&
      !/^```/.test(lines[i]) &&
      !/^#{1,6}\s/.test(lines[i]) &&
      !/^>\s?/.test(lines[i]) &&
      !ul.test(lines[i]) &&
      !ol.test(lines[i])
    ) para.push(lines[i++]);
    const k = key();
    blocks.push(
      <p key={k} style={{ margin: '0.5rem 0' }}>
        {para.map((l, j) => (
          <React.Fragment key={`${k}-${j}`}>
            {j > 0 && <br />}
            {inline(l, `${k}-${j}`)}
          </React.Fragment>
        ))}
      </p>,
    );
  }

  return <div style={{ lineHeight: 1.7, wordBreak: 'break-word', overflowWrap: 'anywhere' }}>{blocks}</div>;
};
