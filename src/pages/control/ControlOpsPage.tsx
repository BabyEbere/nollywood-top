import { Plus, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import type { AdSlotSetting, Channel, SyncRun } from '../../types';
import type { AccentConfig, IntegrationsInfo } from './types';

interface ControlOpsPageProps {
  accentStyle: AccentConfig;
  integrations: IntegrationsInfo | null;
  channels: Channel[];
  onAddChannel: (input: { name: string; handle: string; youtube_channel_id: string }) => Promise<void>;
  onToggleChannel: (channel: Channel) => Promise<void>;
  slotsList: AdSlotSetting[];
  zoneDrafts: Record<string, string>;
  setZoneDrafts: (next: Record<string, string>) => void;
  onUpdateSlot: (slotKey: AdSlotSetting['key'], patch: { enabled?: boolean; zoneId?: string }) => void;
  runs: SyncRun[];
  dryRunning: boolean;
  liveSyncing: boolean;
  onRunSync: (mode: 'dry-run' | 'live') => void;
}

export function ControlOpsPage({
  accentStyle,
  integrations,
  channels,
  onAddChannel,
  onToggleChannel,
  slotsList,
  zoneDrafts,
  setZoneDrafts,
  onUpdateSlot,
  runs,
  dryRunning,
  liveSyncing,
  onRunSync,
}: ControlOpsPageProps) {
  const [chName, setChName] = useState('');
  const [chHandle, setChHandle] = useState('');
  const [chYtId, setChYtId] = useState('');
  const [savingCh, setSavingCh] = useState(false);

  const handleCreateChannel = async () => {
    if (!chName.trim() || (!chHandle.trim() && !chYtId.trim())) return;
    setSavingCh(true);
    try {
      await onAddChannel({
        name: chName.trim(),
        handle: chHandle.trim(),
        youtube_channel_id: chYtId.trim(),
      });
      setChName('');
      setChHandle('');
      setChYtId('');
    } finally {
      setSavingCh(false);
    }
  };
  return (
    <div className="space-y-6">
      {integrations && (
        <section className="grid gap-4 sm:grid-cols-4">
          <div className="admin-v40-card rounded-2xl p-4">
            <p className="text-[11px] uppercase tracking-widest text-[#F4EFF4]/55">Base by PookieTech</p>
            <p className="mt-1.5 font-mono text-sm font-semibold text-[#F4EFF4]">
              {integrations.baseConfigured ? `Connected (${integrations.baseKeyType})` : 'Seed Preview'}
            </p>
          </div>
          <div className="admin-v40-card rounded-2xl p-4">
            <p className="text-[11px] uppercase tracking-widest text-[#F4EFF4]/55">YouTube API v3</p>
            <p className="mt-1.5 font-mono text-sm font-semibold text-[#F4EFF4]">
              {integrations.youtubeConfigured ? 'Configured' : 'Missing Key'}
            </p>
          </div>
          <div className="admin-v40-card rounded-2xl p-4">
            <p className="text-[11px] uppercase tracking-widest text-[#F4EFF4]/55">Gemini Editorial AI</p>
            <p className="mt-1.5 font-mono text-sm font-semibold text-[#F4EFF4]">
              {integrations.geminiConfigured ? 'Ready' : 'Key Required'}
            </p>
          </div>
          <div className="admin-v40-card rounded-2xl p-4">
            <p className="text-[11px] uppercase tracking-widest text-[#F4EFF4]/55">Canonical Origin</p>
            <p className="mt-1.5 truncate font-mono text-xs text-[#F4EFF4]">{integrations.siteUrl}</p>
          </div>
        </section>
      )}

      {/* YouTube Channels to Collect From */}
      <section className="admin-v40-card rounded-[24px] p-6">
        <h2 className="font-serif text-xl font-semibold text-[#F4EFF4]">
          YouTube Channels to Collect Movies From ({channels.length})
        </h2>
        <p className="mt-1 text-xs text-[#F4EFF4]/60">
          New releases (Nov 1, 2026+, 30+ min full features) are collected automatically every 6 hours and
          thumbnails are saved locally.
        </p>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-12">
          <input
            type="text"
            value={chName}
            onChange={(e) => setChName(e.target.value)}
            placeholder="Channel name (e.g. Nollywood Picturestv)"
            className="rounded-xl px-3 py-2 text-xs sm:col-span-4"
          />
          <input
            type="text"
            value={chHandle}
            onChange={(e) => setChHandle(e.target.value)}
            placeholder="@handle (e.g. @NollywoodPicturestv)"
            className="rounded-xl px-3 py-2 font-mono text-xs sm:col-span-3"
          />
          <input
            type="text"
            value={chYtId}
            onChange={(e) => setChYtId(e.target.value)}
            placeholder="Optional UC... Channel ID"
            className="rounded-xl px-3 py-2 font-mono text-xs sm:col-span-3"
          />
          <button
            type="button"
            disabled={savingCh || !chName.trim() || (!chHandle.trim() && !chYtId.trim())}
            onClick={handleCreateChannel}
            className={`inline-flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-50 sm:col-span-2 ${accentStyle.bg}`}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {savingCh ? 'Adding...' : 'Add Channel'}
          </button>
        </div>

        <div className="mt-4 divide-y divide-white/10">
          {channels.map((ch) => (
            <div key={ch.slug} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-sm font-medium text-[#F4EFF4]">{ch.name}</p>
                <p className="font-mono text-[11px] text-[#F4EFF4]/55">
                  {ch.handle || ch.youtube_channel_id || ch.slug} · {ch.movie_count || 0} guides
                </p>
              </div>
              <button
                type="button"
                onClick={() => onToggleChannel(ch)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  ch.is_active !== false
                    ? accentStyle.bg
                    : 'border border-white/15 bg-white/6 text-[#F4EFF4]/70'
                }`}
              >
                {ch.is_active !== false ? 'Collecting' : 'Paused'}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Monetag Ad-Slot Controls */}
      <section className="admin-v40-card rounded-[24px] p-6">
        <h2 className="font-serif text-xl font-semibold text-[#F4EFF4]">Monetag Ad-Slot Controls</h2>
        <p className="mt-1 text-xs text-[#F4EFF4]/60">
          Popunder and SmartLink remain disabled by default during launch to protect SEO engagement.
        </p>

        <div className="mt-4 divide-y divide-white/10">
          {slotsList.map((slot) => (
            <div
              key={slot.key}
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#F4EFF4]">{slot.label}</span>
                  <span className="rounded-full border border-white/12 bg-white/6 px-2 py-0.5 font-mono text-[10px] text-[#F4EFF4]/65">
                    {slot.recommendedForLaunch ? 'Launch Safe' : 'Post-Launch'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#F4EFF4]/60">{slot.description}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={zoneDrafts[slot.key] ?? slot.zoneId}
                  onChange={(e) => setZoneDrafts({ ...zoneDrafts, [slot.key]: e.target.value })}
                  placeholder="Zone ID"
                  className="w-28 rounded-xl px-2.5 py-1.5 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => onUpdateSlot(slot.key, { zoneId: zoneDrafts[slot.key] ?? slot.zoneId })}
                  className="rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-medium text-[#F4EFF4] hover:bg-white/14"
                >
                  Save Zone
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSlot(slot.key, { enabled: !slot.enabled })}
                  className={`min-w-20 rounded-full px-3 py-1.5 text-xs font-semibold ${
                    slot.enabled ? accentStyle.bg : 'border border-white/15 bg-white/6 text-[#F4EFF4]'
                  }`}
                >
                  {slot.enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* YouTube Sync Controls */}
      <section className="admin-v40-card rounded-[24px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#F4EFF4]">
              YouTube Sync Pipeline (Nov 1, 2026+ · Full Features Only)
            </h2>
            <p className="mt-1 text-xs text-[#F4EFF4]/60">
              Skips short clips/trailers under 30 min and never overwrites locked editorial guides.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={dryRunning || liveSyncing}
              onClick={() => onRunSync('dry-run')}
              className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/15 bg-white/8 px-4 py-2 text-xs font-medium text-[#F4EFF4] hover:bg-white/14 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${dryRunning ? 'animate-spin' : ''}`} />
              {dryRunning ? 'Checking...' : 'Run Dry-Run'}
            </button>
            <button
              type="button"
              disabled={dryRunning || liveSyncing}
              onClick={() => onRunSync('live')}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-60 ${accentStyle.bg}`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${liveSyncing ? 'animate-spin' : ''}`} />
              {liveSyncing ? 'Syncing...' : 'Run Live YouTube Sync'}
            </button>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto border-t border-white/10">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 uppercase tracking-widest text-[#F4EFF4]/55">
                <th className="py-3 pr-4 font-medium">Run ID</th>
                <th className="py-3 pr-4 font-medium">Source</th>
                <th className="py-3 pr-4 font-medium">Status</th>
                <th className="py-3 pr-4 font-medium">Imported</th>
                <th className="py-3 font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {runs.map((run) => (
                <tr key={String(run.id)}>
                  <td className="py-3 pr-4 font-mono text-[#F4EFF4]/60">{String(run.id)}</td>
                  <td className="py-3 pr-4 font-mono text-[#F4EFF4]">{run.source}</td>
                  <td className={`py-3 pr-4 font-medium ${accentStyle.text}`}>{run.status}</td>
                  <td className="py-3 pr-4 font-mono tabular-nums">{run.items_imported}</td>
                  <td className="py-3 font-mono text-[#F4EFF4]/60">
                    {new Date(run.ran_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

