/* ─────────────────────────────────────────────────────────────────────────────
 * ResourcesPage — Institutional Knowledge Layer
 *
 * Tabbed surface covering policies, external links, uploaded files, in-app
 * articles, training materials, downloadable forms, and a contact directory.
 * All seven kinds live in a single `resources` table discriminated by `kind`.
 *
 * Authoring is supervisor-only (gated client-side AND by RLS). Employees read,
 * search, filter, open docs, and log views for analytics.
 * ───────────────────────────────────────────────────────────────────────────── */

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { useOrg } from '../contexts/OrgContext';
import {
  useResources,
  useCreateResource,
  useUpdateResource,
  useArchiveResource,
  usePublishResource,
  usePinResource,
  useUploadResourceFile,
  useResourceFileUrl,
  useRecordResourceView,
} from '../hooks/useQueries';
import type { Resource, ResourceKind, ResourceStatus } from '../../types';
import { sanitizeText, sanitizeSearchQuery } from '../utils/sanitize';

/* ── Visual language per kind (fully-qualified for Tailwind JIT) ─────────── */
const KIND_META: Record<ResourceKind, { label: string; icon: string; badge: string; accent: string }> = {
  POLICY:   { label: 'Policies',  icon: 'fa-scale-balanced',   badge: 'bg-slate-100 text-slate-700',   accent: 'bg-slate-700' },
  LINK:     { label: 'Links',     icon: 'fa-arrow-up-right-from-square', badge: 'bg-sky-100 text-sky-700', accent: 'bg-sky-700' },
  FILE:     { label: 'Files',     icon: 'fa-file-lines',       badge: 'bg-indigo-100 text-indigo-700', accent: 'bg-indigo-700' },
  ARTICLE:  { label: 'Articles',  icon: 'fa-book-open',        badge: 'bg-emerald-100 text-emerald-700', accent: 'bg-emerald-700' },
  TRAINING: { label: 'Training',  icon: 'fa-graduation-cap',   badge: 'bg-violet-100 text-violet-700', accent: 'bg-violet-700' },
  FORM:     { label: 'Forms',     icon: 'fa-file-pen',         badge: 'bg-amber-100 text-amber-700',   accent: 'bg-amber-700' },
  CONTACT:  { label: 'Contacts',  icon: 'fa-address-card',     badge: 'bg-rose-100 text-rose-700',     accent: 'bg-rose-700' },
};

const TAB_ORDER: ('ALL' | ResourceKind)[] = ['ALL', 'POLICY', 'LINK', 'FILE', 'ARTICLE', 'TRAINING', 'FORM', 'CONTACT'];

function formatBytes(bytes?: number): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/* ── Lightweight markdown renderer (escapes HTML, supports subset) ────────
 * We intentionally avoid pulling in a full markdown lib for v1. The subset
 * here is "good enough for policies": headings, bold/italic/code, lists,
 * links (with rel=noopener noreferrer), and paragraphs. All raw HTML is
 * stripped by sanitizeText before any regex substitution runs. */
function renderMarkdown(md: string): string {
  const safe = sanitizeText(md);
  const escaped = safe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const lines = escaped.split(/\r?\n/);
  const out: string[] = [];
  let inList = false;
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) { if (inList) { out.push('</ul>'); inList = false; } out.push(''); continue; }
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      if (inList) { out.push('</ul>'); inList = false; }
      const level = h[1].length + 2; // h1->h3, h2->h4, h3->h5
      out.push(`<h${level} class="font-bold text-slate-800 mt-4 mb-2">${h[2]}</h${level}>`);
      continue;
    }
    if (/^[-*]\s+/.test(line)) {
      if (!inList) { out.push('<ul class="list-disc ml-6 space-y-1">'); inList = true; }
      out.push(`<li>${inlineMd(line.replace(/^[-*]\s+/, ''))}</li>`);
      continue;
    }
    if (inList) { out.push('</ul>'); inList = false; }
    out.push(`<p class="mb-2 leading-relaxed">${inlineMd(line)}</p>`);
  }
  if (inList) out.push('</ul>');
  return out.join('\n');
}

function inlineMd(s: string): string {
  return s
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 bg-slate-100 rounded text-[13px]">$1</code>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-sky-700 underline">$1</a>');
}

/* ── Tile components ──────────────────────────────────────────────────── */

interface TileProps {
  resource: Resource;
  onOpen: () => void;
  onPin?: () => void;
  onArchive?: () => void;
  isSupervisor: boolean;
}

function ResourceTile({ resource, onOpen, onPin, onArchive, isSupervisor }: TileProps) {
  const meta = KIND_META[resource.kind];
  return (
    <button
      onClick={onOpen}
      className={`group text-left bg-white rounded-xl border border-slate-200 hover:border-slate-400 hover:shadow-md transition-all p-4 flex flex-col gap-3 relative ${resource.pinned ? 'ring-2 ring-amber-400/70' : ''}`}
    >
      {resource.pinned && (
        <i className="fa-solid fa-thumbtack absolute top-3 right-3 text-amber-500 text-xs" aria-label="Pinned" />
      )}
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 ${meta.accent} rounded-lg flex items-center justify-center text-white shrink-0`}>
          <i className={`fa-solid ${meta.icon}`}></i>
        </div>
        <div className="flex-1 min-w-0">
          <div className={`inline-block text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${meta.badge}`}>{meta.label.slice(0, -1)}</div>
          <h3 className="font-bold text-slate-800 text-sm truncate mt-1">{resource.title}</h3>
        </div>
      </div>
      {resource.summary && (
        <p className="text-[12px] text-slate-600 line-clamp-2">{resource.summary}</p>
      )}
      <div className="flex items-center justify-between mt-auto pt-2 border-t border-slate-100 text-[10px] text-slate-500">
        <span>
          {resource.kind === 'FILE' || resource.kind === 'FORM'
            ? formatBytes(resource.fileSizeBytes)
            : resource.kind === 'LINK' || resource.kind === 'TRAINING'
              ? (resource.url ? new URL(resource.url).hostname : '—')
              : resource.kind === 'CONTACT'
                ? (resource.contactRole || '—')
                : (resource.status === 'DRAFT' ? 'DRAFT' : 'PUBLISHED')}
        </span>
        <span>{resource.departmentId ? 'Dept' : 'Org-wide'}</span>
      </div>
      {isSupervisor && (onPin || onArchive) && (
        <div className="absolute bottom-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {onPin && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => { e.stopPropagation(); onPin(); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); onPin(); } }}
              className="text-[10px] px-2 py-1 bg-slate-100 hover:bg-amber-100 rounded"
              aria-label={resource.pinned ? 'Unpin' : 'Pin'}
            >
              <i className="fa-solid fa-thumbtack"></i>
            </span>
          )}
          {onArchive && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => { e.stopPropagation(); onArchive(); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); onArchive(); } }}
              className="text-[10px] px-2 py-1 bg-slate-100 hover:bg-rose-100 rounded"
              aria-label="Archive"
            >
              <i className="fa-solid fa-box-archive"></i>
            </span>
          )}
        </div>
      )}
    </button>
  );
}

/* ── Reader drawer ─────────────────────────────────────────────────────── */

interface ReaderProps {
  resource: Resource;
  onClose: () => void;
}

function ResourceReader({ resource, onClose }: ReaderProps) {
  const { currentUser } = useAppContext();
  const { org } = useOrg();
  const recordView = useRecordResourceView();
  const fileUrl = useResourceFileUrl();
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);
  const meta = KIND_META[resource.kind];

  useEffect(() => {
    recordView.mutate({ resourceId: resource.id, userId: currentUser.id, orgId: org?.id });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resource.id]);

  useEffect(() => {
    if ((resource.kind === 'FILE' || resource.kind === 'FORM') && resource.filePath) {
      fileUrl.mutate(
        { path: resource.filePath, ttlSeconds: 300 },
        {
          onSuccess: (url) => setDownloadUrl(url),
          onError: (e) => setUrlError((e as Error).message),
        },
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resource.id]);

  const renderedBody = useMemo(
    () => (resource.bodyMd ? renderMarkdown(resource.bodyMd) : ''),
    [resource.bodyMd],
  );

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true">
      <button
        type="button"
        aria-label="Close"
        className="flex-1 bg-slate-900/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="w-full max-w-2xl bg-white shadow-2xl flex flex-col overflow-hidden">
        <div className={`${meta.accent} text-white p-5 flex items-center gap-3`}>
          <i className={`fa-solid ${meta.icon} text-2xl`}></i>
          <div className="flex-1 min-w-0">
            <div className="text-[9px] font-black uppercase tracking-widest opacity-80">{meta.label.slice(0, -1)}</div>
            <h2 className="text-lg font-black truncate">{resource.title}</h2>
          </div>
          <button onClick={onClose} className="w-9 h-9 hover:bg-white/10 rounded-lg" aria-label="Close">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {resource.summary && (
            <p className="text-slate-700 text-sm italic border-l-4 border-slate-200 pl-3">{resource.summary}</p>
          )}

          {resource.kind === 'LINK' && resource.url && (
            <a href={resource.url} target="_blank" rel="noopener noreferrer"
               className="inline-flex items-center gap-2 px-4 py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-lg font-bold text-sm">
              <i className="fa-solid fa-arrow-up-right-from-square"></i> Open {new URL(resource.url).hostname}
            </a>
          )}

          {(resource.kind === 'FILE' || resource.kind === 'FORM') && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-[10px] font-bold text-slate-500 uppercase">{resource.fileMime || 'file'} · {formatBytes(resource.fileSizeBytes)}</div>
              {downloadUrl ? (
                <a href={downloadUrl} target="_blank" rel="noopener noreferrer" download
                   className="mt-2 inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-sm">
                  <i className="fa-solid fa-download"></i> Download
                </a>
              ) : urlError ? (
                <p className="text-rose-600 text-sm mt-2">Unable to generate download link: {urlError}</p>
              ) : (
                <p className="text-slate-500 text-sm mt-2">Preparing download…</p>
              )}
            </div>
          )}

          {resource.kind === 'CONTACT' && (
            <div className="space-y-2 bg-slate-50 border border-slate-200 rounded-lg p-4">
              {resource.contactName && <div className="font-bold text-slate-800">{resource.contactName}</div>}
              {resource.contactRole && <div className="text-sm text-slate-600">{resource.contactRole}</div>}
              {resource.contactPhone && (
                <a href={`tel:${resource.contactPhone}`} className="flex items-center gap-2 text-sky-700 hover:underline text-sm">
                  <i className="fa-solid fa-phone w-4"></i> {resource.contactPhone}
                </a>
              )}
              {resource.contactPager && (
                <div className="flex items-center gap-2 text-slate-700 text-sm">
                  <i className="fa-solid fa-pager w-4"></i> Pager: {resource.contactPager}
                </div>
              )}
              {resource.contactEmail && (
                <a href={`mailto:${resource.contactEmail}`} className="flex items-center gap-2 text-sky-700 hover:underline text-sm">
                  <i className="fa-solid fa-envelope w-4"></i> {resource.contactEmail}
                </a>
              )}
            </div>
          )}

          {renderedBody && (
            <div
              className="prose prose-sm max-w-none text-slate-700"
              // Body is sanitized upstream in renderMarkdown via sanitizeText before any
              // regex substitution runs. No user-supplied HTML can survive.
              dangerouslySetInnerHTML={{ __html: renderedBody }}
            />
          )}

          {resource.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-3 border-t border-slate-100">
              {resource.tags.map(t => (
                <span key={t} className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded">#{t}</span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Editor modal (supervisor-only) ────────────────────────────────────── */

interface EditorProps {
  initial?: Resource;
  onClose: () => void;
}

function ResourceEditor({ initial, onClose }: EditorProps) {
  const { currentUser } = useAppContext();
  const { org } = useOrg();
  const createRes = useCreateResource();
  const updateRes = useUpdateResource();
  const uploadFile = useUploadResourceFile();

  const [kind, setKind] = useState<ResourceKind>(initial?.kind || 'POLICY');
  const [title, setTitle] = useState(initial?.title || '');
  const [summary, setSummary] = useState(initial?.summary || '');
  const [bodyMd, setBodyMd] = useState(initial?.bodyMd || '');
  const [url, setUrl] = useState(initial?.url || '');
  const [file, setFile] = useState<File | null>(null);
  const [tagsStr, setTagsStr] = useState(initial?.tags.join(', ') || '');
  const [scope, setScope] = useState<'org' | 'dept'>(initial?.departmentId ? 'dept' : 'org');
  const [publishNow, setPublishNow] = useState<boolean>(initial?.status === 'PUBLISHED');
  const [contactName, setContactName] = useState(initial?.contactName || '');
  const [contactRole, setContactRole] = useState(initial?.contactRole || '');
  const [contactPhone, setContactPhone] = useState(initial?.contactPhone || '');
  const [contactEmail, setContactEmail] = useState(initial?.contactEmail || '');
  const [contactPager, setContactPager] = useState(initial?.contactPager || '');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setError(null);
    const cleanTitle = sanitizeText(title);
    if (!cleanTitle) { setError('Title is required'); return; }
    setSubmitting(true);
    try {
      let filePath = initial?.filePath;
      let fileMime = initial?.fileMime;
      let fileSizeBytes = initial?.fileSizeBytes;

      if ((kind === 'FILE' || kind === 'FORM') && file) {
        const uploaded = await uploadFile.mutateAsync({
          file,
          orgId: org?.id,
          authorId: currentUser.id,
        });
        filePath = uploaded.path;
        fileMime = uploaded.mime;
        fileSizeBytes = uploaded.sizeBytes;
      }

      if ((kind === 'LINK' || kind === 'TRAINING') && url) {
        try { new URL(url); } catch { setError('URL must be a valid http(s) address'); setSubmitting(false); return; }
      }

      const tags = tagsStr.split(',').map(t => sanitizeText(t).toLowerCase()).filter(Boolean).slice(0, 20);
      const payload: Partial<Resource> = {
        kind,
        title: cleanTitle,
        summary: sanitizeText(summary) || undefined,
        bodyMd: bodyMd ? sanitizeText(bodyMd).slice(0, 50000) : undefined,
        url: url || undefined,
        filePath,
        fileMime,
        fileSizeBytes,
        contactName: kind === 'CONTACT' ? sanitizeText(contactName) || undefined : undefined,
        contactRole: kind === 'CONTACT' ? sanitizeText(contactRole) || undefined : undefined,
        contactPhone: kind === 'CONTACT' ? sanitizeText(contactPhone) || undefined : undefined,
        contactEmail: kind === 'CONTACT' ? sanitizeText(contactEmail) || undefined : undefined,
        contactPager: kind === 'CONTACT' ? sanitizeText(contactPager) || undefined : undefined,
        tags,
        pinned: initial?.pinned || false,
        requiresAck: initial?.requiresAck || false,
        authorId: initial?.authorId || currentUser.id,
        orgId: org?.id,
        departmentId: scope === 'dept' ? currentUser.department : undefined,
        status: publishNow ? 'PUBLISHED' : 'DRAFT',
        publishedAt: publishNow ? new Date().toISOString() : undefined,
        approvedBy: publishNow ? currentUser.id : undefined,
      };

      if (initial) {
        await updateRes.mutateAsync({ id: initial.id, updates: payload });
      } else {
        await createRes.mutateAsync(payload);
      }
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const isContact = kind === 'CONTACT';
  const isFileKind = kind === 'FILE' || kind === 'FORM';
  const isLinkKind = kind === 'LINK';
  const hasBody = kind === 'POLICY' || kind === 'ARTICLE' || kind === 'TRAINING';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-3">
          <i className="fa-solid fa-book-open text-sky-700"></i>
          <h2 className="font-black text-slate-800 uppercase tracking-wide text-sm">
            {initial ? 'Edit Resource' : 'New Resource'}
          </h2>
          <button onClick={onClose} className="ml-auto w-9 h-9 rounded-lg hover:bg-slate-100" aria-label="Close">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Kind</label>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(KIND_META) as ResourceKind[]).map(k => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`px-2 py-2 rounded-lg text-[10px] font-bold uppercase tracking-wide border transition-colors ${
                    kind === k ? `${KIND_META[k].accent} text-white border-transparent` : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <i className={`fa-solid ${KIND_META[k].icon} mr-1`}></i>
                  {KIND_META[k].label.slice(0, -1)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Title *</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              maxLength={200}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              placeholder="e.g., Contrast Reaction Protocol"
            />
          </div>

          <div>
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Summary</label>
            <input
              value={summary}
              onChange={e => setSummary(e.target.value)}
              maxLength={300}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              placeholder="One-line description shown on the tile"
            />
          </div>

          {isLinkKind && (
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">URL *</label>
              <input
                type="url"
                value={url}
                onChange={e => setUrl(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                placeholder="https://kronos.hospital.org"
              />
            </div>
          )}

          {isFileKind && (
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">
                File {initial?.filePath ? '(leave blank to keep current)' : '*'}
              </label>
              <input
                type="file"
                onChange={e => setFile(e.target.files?.[0] || null)}
                className="w-full text-sm"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.md,.docx,.xlsx,.pptx"
              />
              <p className="text-[10px] text-slate-500 mt-1">Max 25 MB. PDF, images, Office docs, markdown, or plain text.</p>
            </div>
          )}

          {hasBody && (
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Body (Markdown)</label>
              <textarea
                value={bodyMd}
                onChange={e => setBodyMd(e.target.value)}
                rows={10}
                maxLength={50000}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                placeholder={'# Section\n\nPolicy text here. **Bold**, *italic*, `code`, and [links](https://example.com) work.'}
              />
            </div>
          )}

          {isContact && (
            <div className="grid grid-cols-2 gap-3">
              <input value={contactName} onChange={e => setContactName(e.target.value)} placeholder="Name" className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <input value={contactRole} onChange={e => setContactRole(e.target.value)} placeholder="Role / Team" className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <input value={contactPhone} onChange={e => setContactPhone(e.target.value)} placeholder="Phone" className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <input value={contactPager} onChange={e => setContactPager(e.target.value)} placeholder="Pager" className="px-3 py-2 border border-slate-300 rounded-lg text-sm" />
              <input value={contactEmail} onChange={e => setContactEmail(e.target.value)} placeholder="Email" className="col-span-2 px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Scope</label>
              <select value={scope} onChange={e => setScope(e.target.value as 'org' | 'dept')} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm">
                <option value="org">Org-wide</option>
                <option value="dept">My Department ({currentUser.department})</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Tags (comma-separated)</label>
              <input value={tagsStr} onChange={e => setTagsStr(e.target.value)} maxLength={300} placeholder="safety, contrast, ct"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={publishNow} onChange={e => setPublishNow(e.target.checked)} />
            Publish immediately (otherwise saves as draft)
          </label>

          {error && (
            <div className="px-3 py-2 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-sm">{error}</div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-4 py-2 text-sm font-black uppercase tracking-wide bg-sky-700 text-white rounded-lg hover:bg-sky-800 disabled:opacity-50"
          >
            {submitting ? 'Saving…' : (initial ? 'Save Changes' : 'Create Resource')}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Main page ────────────────────────────────────────────────────────── */

export default function ResourcesPage() {
  const { currentUser, isSupervisor } = useAppContext();
  const { data: resources = [], isLoading } = useResources();
  const archiveRes = useArchiveResource();
  const publishRes = usePublishResource();
  const pinRes = usePinResource();

  const [tab, setTab] = useState<'ALL' | ResourceKind>('ALL');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'org' | 'dept'>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Resource | null>(null);
  const [editing, setEditing] = useState<Resource | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Keep selected in sync with latest data (so view-count etc. refresh).
  useEffect(() => {
    if (!selected) return;
    const latest = resources.find(r => r.id === selected.id);
    if (latest && latest !== selected) setSelected(latest);
  }, [resources, selected]);

  const filtered = useMemo(() => {
    const q = sanitizeSearchQuery(query).toLowerCase();
    return resources.filter(r => {
      // Employees see only PUBLISHED; supervisors also see drafts.
      if (!isSupervisor && r.status !== 'PUBLISHED') return false;
      if (tab !== 'ALL' && r.kind !== tab) return false;
      if (scopeFilter === 'org' && r.departmentId) return false;
      if (scopeFilter === 'dept' && r.departmentId !== currentUser.department) return false;
      if (q) {
        const hay = `${r.title} ${r.summary || ''} ${r.tags.join(' ')} ${r.bodyMd || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [resources, tab, scopeFilter, query, isSupervisor, currentUser.department]);

  const pinned = useMemo(() => filtered.filter(r => r.pinned), [filtered]);
  const unpinned = useMemo(() => filtered.filter(r => !r.pinned), [filtered]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { ALL: 0 };
    for (const k of Object.keys(KIND_META)) c[k] = 0;
    for (const r of resources) {
      if (!isSupervisor && r.status !== 'PUBLISHED') continue;
      c.ALL += 1;
      c[r.kind] += 1;
    }
    return c;
  }, [resources, isSupervisor]);

  const handlePublish = useCallback((r: Resource) => {
    publishRes.mutate({ id: r.id, approvedBy: currentUser.id });
  }, [publishRes, currentUser.id]);

  return (
    <div className="p-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-black text-slate-800 flex items-center gap-3">
            <i className="fa-solid fa-book-open text-sky-700"></i> Resources
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Institutional policies, tools, forms, and references — one library for everyone.
          </p>
        </div>
        {isSupervisor && (
          <button
            onClick={() => setIsCreating(true)}
            className="px-4 py-2 bg-sky-700 hover:bg-sky-800 text-white rounded-lg font-black uppercase tracking-wide text-xs flex items-center gap-2"
          >
            <i className="fa-solid fa-plus"></i> New Resource
          </button>
        )}
      </div>

      {/* Filter bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3 mb-4 flex flex-wrap items-center gap-2">
        <div className="flex-1 min-w-[200px] relative">
          <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search title, summary, tags, body…"
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-lg text-sm"
          />
        </div>
        <select
          value={scopeFilter}
          onChange={e => setScopeFilter(e.target.value as 'all' | 'org' | 'dept')}
          className="px-3 py-2 border border-slate-200 rounded-lg text-sm"
        >
          <option value="all">All scopes</option>
          <option value="org">Org-wide only</option>
          <option value="dept">My department only</option>
        </select>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-4">
        {TAB_ORDER.map(t => {
          const isActive = tab === t;
          const label = t === 'ALL' ? 'All' : KIND_META[t].label;
          const icon = t === 'ALL' ? 'fa-border-all' : KIND_META[t].icon;
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wide flex items-center gap-2 ${
                isActive ? 'bg-sky-700 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <i className={`fa-solid ${icon}`}></i>
              {label}
              <span className={`text-[9px] ${isActive ? 'text-sky-100' : 'text-slate-400'}`}>{counts[t] ?? 0}</span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="text-center text-slate-500 py-12">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center text-slate-500 py-12 bg-white border border-dashed border-slate-300 rounded-xl">
          <i className="fa-solid fa-folder-open text-4xl text-slate-300 mb-3 block"></i>
          No resources match your filters.
          {isSupervisor && <div className="mt-2 text-xs">Click "New Resource" to add one.</div>}
        </div>
      ) : (
        <>
          {pinned.length > 0 && (
            <div className="mb-6">
              <div className="text-[10px] font-black uppercase tracking-widest text-amber-700 mb-2">
                <i className="fa-solid fa-thumbtack mr-1"></i> Pinned
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {pinned.map(r => (
                  <ResourceTile
                    key={r.id}
                    resource={r}
                    onOpen={() => setSelected(r)}
                    onPin={isSupervisor ? () => pinRes.mutate({ id: r.id, pinned: !r.pinned }) : undefined}
                    onArchive={isSupervisor ? () => { if (confirm(`Archive "${r.title}"?`)) archiveRes.mutate(r.id); } : undefined}
                    isSupervisor={isSupervisor}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {unpinned.map(r => (
              <ResourceTile
                key={r.id}
                resource={r}
                onOpen={() => setSelected(r)}
                onPin={isSupervisor ? () => pinRes.mutate({ id: r.id, pinned: !r.pinned }) : undefined}
                onArchive={isSupervisor ? () => { if (confirm(`Archive "${r.title}"?`)) archiveRes.mutate(r.id); } : undefined}
                isSupervisor={isSupervisor}
              />
            ))}
          </div>
        </>
      )}

      {/* Supervisor "draft" strip (inline publish) */}
      {isSupervisor && (() => {
        const drafts = resources.filter(r => r.status === 'DRAFT');
        if (drafts.length === 0) return null;
        return (
          <div className="mt-8 bg-amber-50 border border-amber-200 rounded-xl p-4">
            <div className="text-[10px] font-black uppercase tracking-widest text-amber-700 mb-2">
              <i className="fa-solid fa-pen-to-square mr-1"></i> Your Drafts ({drafts.length})
            </div>
            <ul className="divide-y divide-amber-200">
              {drafts.map(d => (
                <li key={d.id} className="py-2 flex items-center justify-between">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-800 truncate">{d.title}</div>
                    <div className="text-[10px] text-slate-500">{KIND_META[d.kind].label.slice(0, -1)} · {d.departmentId ? 'Dept' : 'Org-wide'}</div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setEditing(d)} className="px-2 py-1 text-xs bg-white border border-amber-300 rounded hover:bg-amber-100">Edit</button>
                    <button onClick={() => handlePublish(d)} className="px-2 py-1 text-xs bg-sky-700 text-white rounded hover:bg-sky-800">Publish</button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })()}

      {selected && <ResourceReader resource={selected} onClose={() => setSelected(null)} />}
      {(isCreating || editing) && (
        <ResourceEditor
          initial={editing || undefined}
          onClose={() => { setIsCreating(false); setEditing(null); }}
        />
      )}
    </div>
  );
}
