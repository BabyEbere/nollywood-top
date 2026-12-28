import { ExternalLink, Plus, Save, Search, Upload } from 'lucide-react';
import { type ChangeEvent, useMemo, useState } from 'react';
import { CastAvatar } from '../../components/CastAvatar';
import { Link } from '../../components/RouterContext';
import type { CastMember } from '../../types';
import type { AccentConfig } from './types';

interface ControlCastPageProps {
  accentStyle: AccentConfig;
  castDirectory: CastMember[];
  editingCast: {
    slug: string;
    name: string;
    role_notes: string;
    avatar_url: string;
    isNew?: boolean;
  } | null;
  setEditingCast: (
    next: {
      slug: string;
      name: string;
      role_notes: string;
      avatar_url: string;
      isNew?: boolean;
    } | null
  ) => void;
  savingCast: boolean;
  uploadingAvatar: boolean;
  onUploadAvatarFile: (e: ChangeEvent<HTMLInputElement>) => void;
  onSaveCastProfile: () => void;
}

export function ControlCastPage({
  accentStyle,
  castDirectory,
  editingCast,
  setEditingCast,
  savingCast,
  uploadingAvatar,
  onUploadAvatarFile,
  onSaveCastProfile,
}: ControlCastPageProps) {
  const [castSearch, setCastSearch] = useState('');

  const filteredCast = useMemo(() => {
    const q = castSearch.trim().toLowerCase();
    if (!q) return castDirectory;
    return castDirectory.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        String(c.role_notes || '').toLowerCase().includes(q)
    );
  }, [castDirectory, castSearch]);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <aside className="lg:col-span-5">
        <div className="admin-v40-card rounded-[24px] p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-lg font-semibold text-[#F4EFF4]">
              Cast Directory ({castDirectory.length})
            </h2>
            <button
              type="button"
              onClick={() =>
                setEditingCast({
                  slug: '',
                  name: '',
                  role_notes: '',
                  avatar_url: '',
                  isNew: true,
                })
              }
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${accentStyle.bg}`}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Actor
            </button>
          </div>

          <div className="relative mt-3">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#F4EFF4]/45"
              aria-hidden="true"
            />
            <input
              type="search"
              value={castSearch}
              onChange={(e) => setCastSearch(e.target.value)}
              placeholder="Search actors..."
              className="w-full rounded-xl py-2 pr-3 pl-8 text-xs"
            />
          </div>

          <div className="mt-3 max-h-[600px] divide-y overflow-y-auto rounded-2xl border border-white/10">
            {filteredCast.map((person) => (
              <button
                key={person.slug}
                type="button"
                onClick={() =>
                  setEditingCast({
                    slug: person.slug,
                    name: person.name,
                    role_notes: person.role_notes || '',
                    avatar_url: person.avatar_url || '',
                  })
                }
                className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                  editingCast?.slug === person.slug ? 'bg-white/10' : 'hover:bg-white/5'
                }`}
              >
                <CastAvatar name={person.name} avatarUrl={person.avatar_url} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#F4EFF4]">{person.name}</p>
                  <p className="font-mono text-[11px] text-[#F4EFF4]/55">
                    {person.credit_count || 0} credits ·{' '}
                    {person.avatar_url ? 'Portrait uploaded' : 'Monogram'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </aside>

      <section className="lg:col-span-7">
        {!editingCast ? (
          <div className="admin-v40-card rounded-[24px] p-12 text-center text-sm text-[#F4EFF4]/60">
            Select an actor on the left or click New Actor to upload a reusable portrait.
          </div>
        ) : (
          <div className="admin-v40-card rounded-[24px] p-6 space-y-5">
            <div className="flex items-center gap-4">
              <CastAvatar name={editingCast.name || 'Actor'} avatarUrl={editingCast.avatar_url} size="lg" />
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#F4EFF4]">
                  {editingCast.name || 'New Cast Member'}
                </h3>
                <p className="text-xs text-[#F4EFF4]/60">
                  Saved portrait automatically updates every movie &amp; cast page featuring this actor.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#F4EFF4]/75">Actor Name *</label>
                <input
                  type="text"
                  value={editingCast.name}
                  onChange={(e) => setEditingCast({ ...editingCast, name: e.target.value })}
                  className="mt-1 w-full rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#F4EFF4]/75">Slug</label>
                <input
                  type="text"
                  value={editingCast.slug}
                  onChange={(e) => setEditingCast({ ...editingCast, slug: e.target.value })}
                  placeholder="auto-generated"
                  className="mt-1 w-full rounded-xl px-3 py-2 font-mono text-xs"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="block text-xs font-medium text-[#F4EFF4]/75">
                Reusable Portrait Image (Upload JPG/PNG/WebP or paste URL)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs font-medium text-[#F4EFF4] hover:bg-white/14">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{uploadingAvatar ? 'Uploading...' : 'Upload Portrait'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={onUploadAvatarFile}
                    className="sr-only"
                  />
                </label>
                {editingCast.avatar_url && (
                  <button
                    type="button"
                    onClick={() => setEditingCast({ ...editingCast, avatar_url: '' })}
                    className="text-xs text-rose-300 hover:underline"
                  >
                    Clear Portrait
                  </button>
                )}
              </div>
              <input
                type="text"
                value={editingCast.avatar_url}
                onChange={(e) => setEditingCast({ ...editingCast, avatar_url: e.target.value })}
                placeholder="https://... or /uploads/cast/..."
                className="w-full rounded-xl px-3 py-2 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F4EFF4]/75">
                Bio &amp; Notable Role Notes
              </label>
              <textarea
                rows={4}
                value={editingCast.role_notes}
                onChange={(e) => setEditingCast({ ...editingCast, role_notes: e.target.value })}
                placeholder="Brief career overview and signature Nollywood character archetypes..."
                className="mt-1 w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              {editingCast.slug && !editingCast.isNew ? (
                <Link
                  to={`/cast/${editingCast.slug}`}
                  className={`inline-flex items-center gap-1 text-xs font-medium hover:underline ${accentStyle.text}`}
                >
                  View Public Cast Page
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <span />
              )}
              <button
                type="button"
                disabled={savingCast}
                onClick={onSaveCastProfile}
                className={`inline-flex min-h-10 items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold disabled:opacity-60 ${accentStyle.bg}`}
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                {savingCast ? 'Saving...' : 'Save Cast Profile'}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

