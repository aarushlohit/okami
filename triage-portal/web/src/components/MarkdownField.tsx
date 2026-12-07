import React, { useRef, useState } from 'react';
import { triageApi } from '../api';
import { Markdown } from './Markdown';

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  rows?: number;
  placeholder?: string;
  minChars?: number;
}

const bar: React.CSSProperties = { display: 'flex', gap: '0.25rem', alignItems: 'center', flexWrap: 'wrap', padding: '0.3rem 0.4rem', background: '#fdeef0', border: '1px solid #f1cfd3', borderBottom: 0, borderRadius: '3px 3px 0 0' };
const tool: React.CSSProperties = { background: 'transparent', border: '1px solid transparent', color: '#7d0a1a', borderRadius: 3, padding: '0.2rem 0.55rem', fontSize: '0.82rem', fontWeight: 600 };

// A text box that takes Markdown, previews it, and accepts images by
// attaching, pasting or dropping them.
export const MarkdownField: React.FC<Props> = ({ id, label, value, onChange, required, rows = 5, placeholder, minChars }) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [busy, setBusy] = useState(0);
  const [note, setNote] = useState<string | null>(null);

  const insert = (before: string, after = '', fallback = '') => {
    const el = ref.current;
    const start = el ? el.selectionStart : value.length;
    const end = el ? el.selectionEnd : value.length;
    const picked = value.slice(start, end) || fallback;
    onChange(value.slice(0, start) + before + picked + after + value.slice(end));
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const pos = start + before.length + picked.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const upload = async (files: File[]) => {
    const images = files.filter((f) => f.type.startsWith('image/'));
    if (!images.length) return;
    setNote(null);
    for (const f of images) {
      setBusy((n) => n + 1);
      const res = await triageApi.uploadImage(f);
      setBusy((n) => n - 1);
      if (res.success && res.data) insert(`\n${res.data.markdown}\n`);
      else setNote(res.error?.message || 'Could not upload that image.');
    }
  };

  return (
    <div style={{ marginBottom: '0.9rem' }}>
      <label htmlFor={id} style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#7d0a1a', marginBottom: '0.35rem' }}>
        {label}
        {required && <span style={{ color: '#c8102e' }}> *</span>}
      </label>

      <div style={bar} role="toolbar" aria-label={`${label} formatting`}>
        <button type="button" style={{ ...tool, background: tab === 'write' ? '#c8102e' : 'transparent', color: tab === 'write' ? '#fff' : '#7d0a1a' }} onClick={() => setTab('write')}>Write</button>
        <button type="button" style={{ ...tool, background: tab === 'preview' ? '#c8102e' : 'transparent', color: tab === 'preview' ? '#fff' : '#7d0a1a' }} onClick={() => setTab('preview')}>Preview</button>
        <span style={{ width: 1, alignSelf: 'stretch', background: '#f1cfd3', margin: '0 0.3rem' }} />
        <button type="button" style={tool} title="Bold" onClick={() => insert('**', '**', 'bold text')}><b>B</b></button>
        <button type="button" style={tool} title="Italic" onClick={() => insert('*', '*', 'italic text')}><i>I</i></button>
        <button type="button" style={tool} title="Inline code" onClick={() => insert('`', '`', 'code')}>{'</>'}</button>
        <button type="button" style={tool} title="Code block" onClick={() => insert('\n```\n', '\n```\n', 'code')}>Block</button>
        <button type="button" style={tool} title="Bulleted list" onClick={() => insert('\n- ', '', 'item')}>List</button>
        <button type="button" style={tool} title="Link" onClick={() => insert('[', '](https://)', 'link text')}>Link</button>
        <button type="button" style={{ ...tool, marginLeft: 'auto', border: '1px solid #c8102e' }} onClick={() => fileRef.current?.click()}>Attach image</button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          multiple
          hidden
          onChange={(e) => {
            upload(Array.from(e.target.files || []));
            e.target.value = '';
          }}
        />
      </div>

      {tab === 'write' ? (
        <textarea
          id={id}
          ref={ref}
          rows={rows}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onPaste={(e) => {
            const files = Array.from(e.clipboardData.files);
            if (files.some((f) => f.type.startsWith('image/'))) {
              e.preventDefault();
              upload(files);
            }
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const files = Array.from(e.dataTransfer.files);
            if (files.some((f) => f.type.startsWith('image/'))) {
              e.preventDefault();
              upload(files);
            }
          }}
          style={{ width: '100%', boxSizing: 'border-box', border: '1px solid #f1cfd3', borderRadius: '0 0 3px 3px', padding: '0.6rem 0.75rem', fontSize: '0.9rem', color: '#7d0a1a', background: '#fff', resize: 'vertical', lineHeight: 1.6, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace' }}
        />
      ) : (
        <div style={{ minHeight: `${rows * 1.6}rem`, border: '1px solid #f1cfd3', borderRadius: '0 0 3px 3px', padding: '0.4rem 0.9rem', background: '#fff', color: '#7d0a1a', fontSize: '0.92rem' }}>
          {value.trim() ? <Markdown text={value} /> : <span style={{ color: '#b0626d' }}>Nothing to preview yet.</span>}
        </div>
      )}

      <div style={{ fontSize: '0.75rem', color: '#a8404f', marginTop: '0.3rem', lineHeight: 1.5 }}>
        Markdown supported. Paste, drop or attach screenshots (PNG, JPEG, GIF, WebP, up to 4 MB).
        {minChars !== undefined && ` ${value.length}/${minChars} characters minimum for full credit.`}
        {busy > 0 && <strong> Uploading {busy} image{busy > 1 ? 's' : ''}…</strong>}
      </div>
      {note && <div role="alert" style={{ fontSize: '0.8rem', color: '#c8102e', marginTop: '0.25rem', fontWeight: 600 }}>{note}</div>}
    </div>
  );
};
