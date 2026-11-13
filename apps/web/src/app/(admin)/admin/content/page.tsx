'use client';

import { useState } from 'react';
import { Shell, useFetch, useAction, Drawer, Field, LtField, Switch, NumberInput, ImageField, Pill, Empty, L3, fmtDay, type LT } from '@/components/admin/kit';
import { admin } from '@/lib/api';
import { Icon } from '@/components/Icon';

interface Post { id: string; slug: string; title: LT; excerpt: LT; body: LT[]; quote: LT; img: string; author: string; minutes: number; cat: LT; featured: boolean; published: boolean; publishedAt: string }
interface Faq { id: string; grp: string; q: LT; a: LT; sort: number; active: boolean }
const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const paras = (b: LT[], k: 'en' | 'fr' | 'ar') => b.map((x) => x[k] ?? x.en).join('\n\n');
const toBody = (en: string, fr: string, ar: string): LT[] => en.split(/\n\s*\n/).filter((x) => x.trim()).map((x, i) => ({ en: x.trim(), fr: (fr.split(/\n\s*\n/)[i] ?? x).trim(), ar: (ar.split(/\n\s*\n/)[i] ?? x).trim() }));
type PF = Omit<Post, 'id' | 'body' | 'publishedAt'> & { id?: string; bodyEn: string; bodyFr: string; bodyAr: string; date: string };

function Posts() {
  const { data, reload } = useFetch<Post[]>('/posts'); const act = useAction();
  const [f, setF] = useState<PF | null>(null);
  const edit = (p?: Post) => setF(p ? { ...p, bodyEn: paras(p.body, 'en'), bodyFr: paras(p.body, 'fr'), bodyAr: paras(p.body, 'ar'), date: p.publishedAt.slice(0, 10) } : { slug: '', title: { en: '' }, excerpt: { en: '' }, quote: { en: '' }, img: 'flat-white', author: 'Salma', minutes: 3, cat: { en: 'Brewing', fr: 'Préparation', ar: 'التحضير' }, featured: false, published: true, bodyEn: '', bodyFr: '', bodyAr: '', date: new Date().toISOString().slice(0, 10) });
  const save = async () => {
    if (!f) return;
    const { id, bodyEn, bodyFr, bodyAr, date, ...rest } = f;
    const body = { ...rest, body: toBody(bodyEn, bodyFr, bodyAr), publishedAt: new Date(`${date}T08:00:00Z`).toISOString() };
    const r = await act(() => (id ? admin.put(`/posts/${id}`, body) : admin.post('/posts', body)), 'Article saved');
    if (r) { setF(null); reload(); }
  };
  return (
    <>
      <div className="toolbar"><button className="btn btn--sm btn--accent grow" onClick={() => edit()}><Icon name="plus" />New article</button></div>
      <div className="panel"><table className="tbl"><thead><tr><th>Article</th><th>Published</th><th>Status</th><th /></tr></thead><tbody>
        {(data ?? []).map((p) => (<tr key={p.id}><td><b>{L3(p.title)}</b>{p.featured && <> <Pill s="active">featured</Pill></>}<br /><small className="muted">{L3(p.cat)} · {p.minutes} min · {p.author}</small></td><td>{fmtDay(p.publishedAt)}</td><td>{p.published ? <Pill s="active">live</Pill> : <Pill s="paused">draft</Pill>}</td>
          <td style={{ whiteSpace: 'nowrap' }}><button className="btn btn--xs btn--ghost" onClick={() => edit(p)}>Edit</button> <button className="btn btn--xs btn--ghost" onClick={async () => { if (!window.confirm('Delete this article?')) return; if (await act(() => admin.del(`/posts/${p.id}`), 'Deleted')) reload(); }}>Delete</button></td></tr>))}
      </tbody></table>{(data ?? []).length === 0 && <Empty>No articles.</Empty>}</div>
      {f && (
        <Drawer title={f.id ? 'Edit article' : 'New article'} onClose={() => setF(null)} footer={<><button className="btn btn--ghost btn--sm" onClick={() => setF(null)}>Cancel</button><button className="btn btn--accent btn--sm" onClick={save}>Save</button></>}>
          <div className="form-grid">
            <LtField label="Title" value={f.title} onChange={(v) => setF({ ...f, title: v, slug: f.id || f.slug ? f.slug : slugify(v.en) })} />
            <LtField label="Summary (shown in lists and search results)" value={f.excerpt} onChange={(v) => setF({ ...f, excerpt: v })} multiline />
            <LtField label="Pull quote" value={f.quote} onChange={(v) => setF({ ...f, quote: v })} multiline />
            <LtField label="Category" value={f.cat} onChange={(v) => setF({ ...f, cat: v })} />
            <Field label="Text (EN). Separate paragraphs with a blank line." full><textarea className="textarea" style={{ minHeight: 180 }} value={f.bodyEn} onChange={(e) => setF({ ...f, bodyEn: e.target.value })} /></Field>
            <Field label="Text (FR), same paragraphs" full><textarea className="textarea" style={{ minHeight: 140 }} value={f.bodyFr} onChange={(e) => setF({ ...f, bodyFr: e.target.value })} /></Field>
            <Field label="Text (AR), same paragraphs" full><textarea className="textarea" dir="rtl" style={{ minHeight: 140 }} value={f.bodyAr} onChange={(e) => setF({ ...f, bodyAr: e.target.value })} /></Field>
            <Field label="Slug"><input className="input" value={f.slug} onChange={(e) => setF({ ...f, slug: slugify(e.target.value) })} disabled={!!f.id} /></Field>
            <Field label="Author"><input className="input" value={f.author} onChange={(e) => setF({ ...f, author: e.target.value })} /></Field>
            <Field label="Reading time (minutes)"><NumberInput value={f.minutes} onChange={(v) => setF({ ...f, minutes: v ?? 3 })} min={1} max={60} /></Field>
            <Field label="Publish date"><input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Cover photo" full><ImageField value={f.img} onChange={(v) => setF({ ...f, img: v })} /></Field>
            <div className="full" style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}><Switch on={f.published} onChange={(v) => setF({ ...f, published: v })} label="Published" /><Switch on={f.featured} onChange={(v) => setF({ ...f, featured: v })} label="Featured at the top" /></div>
          </div>
        </Drawer>
      )}
    </>
  );
}

function Faqs() {
  const { data, reload } = useFetch<Faq[]>('/faq'); const act = useAction();
  const [f, setF] = useState<(Omit<Faq, 'id'> & { id?: string }) | null>(null);
  const groups = [['order', 'Ordering and pickup'], ['pay', 'Payment'], ['allergy', 'Allergens and diets'], ['beans', 'Beans and plans'], ['club', 'Club and stamps'], ['privacy', 'Privacy and your data']];
  return (
    <>
      <div className="toolbar"><button className="btn btn--sm btn--accent grow" onClick={() => setF({ grp: 'order', q: { en: '' }, a: { en: '' }, sort: (data?.length ?? 0) + 1, active: true })}><Icon name="plus" />New question</button></div>
      <div className="panel"><table className="tbl"><thead><tr><th>Question</th><th>Group</th><th>Status</th><th /></tr></thead><tbody>
        {(data ?? []).map((q) => (<tr key={q.id}><td><b>{L3(q.q)}</b></td><td>{groups.find((g) => g[0] === q.grp)?.[1]}</td><td>{q.active ? <Pill s="active">live</Pill> : <Pill s="paused">hidden</Pill>}</td><td style={{ whiteSpace: 'nowrap' }}><button className="btn btn--xs btn--ghost" onClick={() => setF(q)}>Edit</button> <button className="btn btn--xs btn--ghost" onClick={async () => { if (!window.confirm('Delete?')) return; if (await act(() => admin.del(`/faq/${q.id}`), 'Deleted')) reload(); }}>×</button></td></tr>))}
      </tbody></table></div>
      {f && (<Drawer title={f.id ? 'Edit question' : 'New question'} onClose={() => setF(null)} footer={<button className="btn btn--accent btn--sm" onClick={async () => { const { id, ...b } = f as Faq; const r = await act(() => (id ? admin.put(`/faq/${id}`, b) : admin.post('/faq', b)), 'Saved'); if (r) { setF(null); reload(); } }}>Save</button>}>
        <LtField label="Question" value={f.q} onChange={(v) => setF({ ...f, q: v })} />
        <LtField label="Answer" value={f.a} onChange={(v) => setF({ ...f, a: v })} multiline />
        <div className="form-grid"><Field label="Group"><select className="select" value={f.grp} onChange={(e) => setF({ ...f, grp: e.target.value })}>{groups.map(([k, l]) => (<option key={k} value={k}>{l}</option>))}</select></Field><Field label="Sort order"><NumberInput value={f.sort} onChange={(v) => setF({ ...f, sort: v ?? 0 })} /></Field></div>
        <Switch on={f.active} onChange={(v) => setF({ ...f, active: v })} label="Visible on the site" />
      </Drawer>)}
    </>
  );
}

export default function Page() {
  const [tab, setTab] = useState<'posts' | 'faq'>('posts');
  return (
    <Shell title="Journal and FAQ" area="content">
      <div className="tabs" role="tablist">{([['posts', 'Journal'], ['faq', 'FAQ']] as const).map(([k, l]) => (<button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>))}</div>
      {tab === 'posts' ? <Posts /> : <Faqs />}
    </Shell>
  );
}
