// Configurable Monetag ad-slot manager for Nollywood.top.
// Popunder and SmartLink placements remain strictly disabled by default during launch
// to protect organic SEO engagement and reader retention.

const ALLOWED_SLOTS = ['inPagePush', 'vignette', 'pushNotifications', 'popunder', 'smartLink'];

function parseBoolEnv(name, fallback = false) {
  const raw = typeof process !== 'undefined' ? process.env?.[name] : undefined;
  if (raw === undefined) return fallback;
  return String(raw).toLowerCase() === 'true';
}

const runtimeConfig = {
  inPagePush: {
    key: 'inPagePush',
    label: 'In-Page Push',
    description: 'Non-intrusive native notification bar rendered after editorial synopsis content.',
    recommendedForLaunch: true,
    enabled: parseBoolEnv('AD_IN_PAGE_PUSH', false),
    zoneId: (typeof process !== 'undefined' ? process.env?.MONETAG_IN_PAGE_ZONE : '') || '',
  },
  vignette: {
    key: 'vignette',
    label: 'Vignette Banner',
    description: 'Subtle inter-navigation banner slot shown only after dwell time and user intent.',
    recommendedForLaunch: true,
    enabled: parseBoolEnv('AD_VIGNETTE', false),
    zoneId: (typeof process !== 'undefined' ? process.env?.MONETAG_VIGNETTE_ZONE : '') || '',
  },
  pushNotifications: {
    key: 'pushNotifications',
    label: 'Push Notifications',
    description: 'Optional opt-in browser alert subscription for new channel release guides.',
    recommendedForLaunch: true,
    enabled: parseBoolEnv('AD_PUSH_NOTIFICATIONS', false),
    zoneId: (typeof process !== 'undefined' ? process.env?.MONETAG_PUSH_ZONE : '') || '',
  },
  popunder: {
    key: 'popunder',
    label: 'Popunder (Launch Locked Off)',
    description: 'Aggressive background tab format. Keep disabled during early SEO trust building.',
    recommendedForLaunch: false,
    enabled: parseBoolEnv('AD_POPUNDER', false),
    zoneId: '',
  },
  smartLink: {
    key: 'smartLink',
    label: 'Direct SmartLink (Launch Locked Off)',
    description: 'Direct redirect format. Keep disabled during initial launch to prevent bounce penalties.',
    recommendedForLaunch: false,
    enabled: parseBoolEnv('AD_SMARTLINK', false),
    zoneId: '',
  },
};

export function getAdConfig() {
  return Object.fromEntries(
    ALLOWED_SLOTS.map((key) => [key, { ...runtimeConfig[key] }])
  );
}

export function updateAdSlot(slotKey, patch = {}) {
  if (!ALLOWED_SLOTS.includes(slotKey)) {
    throw new Error(`Unsupported ad slot: ${slotKey}`);
  }

  const slot = runtimeConfig[slotKey];
  if (typeof patch.enabled === 'boolean') {
    slot.enabled = patch.enabled;
  }
  if (typeof patch.zoneId === 'string') {
    const cleanZone = patch.zoneId.trim();
    if (cleanZone !== '' && !/^[a-zA-Z0-9_-]{3,32}$/.test(cleanZone)) {
      throw new Error('Zone ID must be 3 to 32 alphanumeric characters.');
    }
    slot.zoneId = cleanZone;
  }

  return getAdConfig();
}
