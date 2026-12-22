import * as THREE from "three";
import { staticFile } from "remotion";

/** the app icons we have, by short name */
export const APPS = {
  chrome: "com.android.chrome", settings: "com.android.settings", play: "com.android.vending", claude: "com.anthropic.claude", brave: "com.brave.browser",
  maps: "com.google.android.apps.maps", photos: "com.google.android.apps.photos", ytmusic: "com.google.android.apps.youtube.music", gmail: "com.google.android.gm",
  youtube: "com.google.android.youtube", instagram: "com.instagram.android", reddit: "com.reddit.frontpage", calendar: "com.samsung.android.calendar",
  phone: "com.samsung.android.dialer", messages: "com.samsung.android.messaging", camera: "com.sec.android.app.camera", clock: "com.sec.android.app.clockpackage",
  calculator: "com.sec.android.app.popupcalculator", gallery: "com.sec.android.gallery3d", spotify: "com.spotify.music", whatsapp: "com.whatsapp",
  firefox: "org.mozilla.firefox", telegram: "org.telegram.messenger",
} as const;
export type App = keyof typeof APPS;
export const APP_LIST = Object.keys(APPS) as App[];

const files: Record<string, string> = { home: "screens/home.png", appicon: "app-icon.png" };
for (const a of APP_LIST) { files[`tile/${a}`] = `icons/${APPS[a]}.png`; files[`ball/${a}`] = `marbles/${APPS[a]}.png`; }
/** add pictures of your own before the first draw: `loadExtra({ "drawer_shelf": "screens/drawer_shelf.png" })`, then `tex("drawer_shelf")`. Film segments pass them as `assets`. */
export const loadExtra = (more: Record<string, string>) => Promise.all(Object.entries(more).filter(([k]) => !cache.has(k)).map(async ([k, f]) => { cache.set(k, await loadTex(f)); }));
export const loadTex = async (f: string) => {
  const t = await new THREE.TextureLoader().loadAsync(staticFile(f));
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
};
const cache = new Map<string, THREE.Texture>();
let all: Promise<void> | null = null;
/** Load every picture once, before the first draw. Add new screens to `files`. */
export const loadAssets = () =>
  (all ??= Promise.all(Object.entries(files).map(async ([k, f]) => {
    cache.set(k, await loadTex(f));
  })).then(() => undefined));
export const tex = (k: string) => { const t = cache.get(k); if (!t) throw new Error(`asset not loaded: ${k}`); return t; };
