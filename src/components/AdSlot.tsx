import { useEffect, useState } from 'react';
import type { AdConfigMap, AdSlotSetting } from '../types';

interface AdSlotProps {
  format: AdSlotSetting['key'];
  adConfig: AdConfigMap | null;
}

export function AdSlot({ format, adConfig }: AdSlotProps) {
  const [dwellReady, setDwellReady] = useState(format === 'inPagePush');
  const slot = adConfig?.[format];

  // Respect non-aggressive launch policy: vignette/push wait for genuine dwell intent.
  useEffect(() => {
    if (format === 'inPagePush') {
      setDwellReady(true);
      return;
    }
    const timer = window.setTimeout(() => setDwellReady(true), 10000);
    return () => window.clearTimeout(timer);
  }, [format]);

  useEffect(() => {
    if (!slot || !slot.enabled || !slot.zoneId || !dwellReady) return;
    if (!slot.recommendedForLaunch) return;

    const hostname = window.location.hostname;
    const isLocalOrPreview =
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.endsWith('.run.app');
    if (isLocalOrPreview) {
      return;
    }

    const scriptId = `monetag-${slot.key}-${slot.zoneId}`;
    if (document.getElementById(scriptId)) return;

    const script = document.createElement('script');
    script.id = scriptId;
    script.async = true;
    script.dataset.zone = slot.zoneId;
    script.src = 'https://alwingulla.com/88/tag.min.js';
    document.body.appendChild(script);

    return () => {
      const existing = document.getElementById(scriptId);
      if (existing) existing.remove();
    };
  }, [slot, dwellReady, format]);

  if (!slot || !slot.enabled || !slot.zoneId || !dwellReady) {
    return null;
  }

  return (
    <aside
      aria-label={`Monetag ${slot.label} placement`}
      data-ad-slot={slot.key}
      data-ad-zone={slot.zoneId}
      className="my-8 rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/70 px-5 py-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C564F]">
        <span className="font-medium uppercase tracking-widest">Sponsored Placement</span>
        <span className="font-mono tabular-nums">
          {slot.label} · Zone {slot.zoneId}
        </span>
      </div>
    </aside>
  );
}
