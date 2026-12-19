// Platform identity derived from the real destinations in site.json (order preserved).
import { site } from './catalog.js';

const PLATFORMS = [
  { test: /youtube\.com\/@/, id: 'youtube', name: 'YouTube' },
  { test: /t\.me\//, id: 'telegram', name: 'Telegram' },
  { test: /discord\./, id: 'discord', name: 'Discord' },
  { test: /twitch\.tv\//, id: 'twitch', name: 'Twitch' },
  { test: /github\.com\//, id: 'github', name: 'GitHub' },
  { test: /tiktok\.com\//, id: 'tiktok', name: 'TikTok' },
  { test: /(x|twitter)\.com\//, id: 'x', name: 'X' },
];

export const socials = site.socials.map((url) => {
  const p = PLATFORMS.find((x) => x.test.test(url)) ?? { id: 'link', name: new URL(url).hostname };
  const handle = p.id === 'youtube' ? '@' + url.split('/@')[1] : null;
  const channel = handle ? site.channels.find((c) => c.handle === handle) : null;
  return {
    url,
    platform: p.id,
    name: channel?.name ?? p.name,
    label: handle ? `YouTube ${handle}` : p.name,
    handle,
    channel,
  };
});

// The live header shows every destination except the second YouTube channel.
export const headerSocials = socials.filter((s, i) => !(s.platform === 'youtube' && socials.findIndex((x) => x.platform === 'youtube') !== i));
