/**
 * Ad-click attribution for leads, without Google's advertising cookies.
 *
 * The cookie banner keeps `ad_storage` denied, so Google Ads cannot rely on
 * its own `_gcl_*` cookies here. When a visitor lands from an ad, the click
 * id Google appends to the URL (`gclid`, or `gbraid` / `wbraid` when the
 * click has no gclid) and the UTM tags are kept for 90 days — the window
 * Google accepts for an offline conversion — in three first-party places:
 *
 *   - a cookie (`tavnit_attr`, SameSite=Lax), sent on the download request
 *     and readable in a new tab
 *   - localStorage, which survives closing the tab and is shared across tabs
 *   - sessionStorage, the original same-tab copy
 *
 * sessionStorage alone loses the click. It is per tab, and the email
 * confirmation link usually opens a new one (the GA4 lead marker in
 * analytics.ts already keeps a cookie for that reason). It is also gone
 * when the tab closes, so a download later in the 90-day window arrived
 * with no click id.
 *
 * A later visit that is not itself an ad click does not overwrite a stored
 * click id. Nothing is stored for visitors who did not arrive with one of
 * these parameters. The code only reads the parameters auto-tagging (or a
 * final URL) put on the landing URL; it does not turn auto-tagging on.
 */

export const ATTRIBUTION_KEYS = [
  "gclid",
  "gbraid",
  "wbraid",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
] as const;

export type AttributionKey = (typeof ATTRIBUTION_KEYS)[number];
export type Attribution = Partial<Record<AttributionKey | "landing_page", string>>;

const STORAGE_KEY = "tavnit_attribution";
/** Short name: the value is a small JSON blob and cookies are tight. */
export const ATTRIBUTION_COOKIE = "tavnit_attr";
/** Google Ads accepts an offline click conversion for 90 days. */
export const ATTRIBUTION_TTL_MS = 90 * 24 * 60 * 60 * 1000;
const FUTURE_SKEW_MS = 60 * 1000;

interface StoredAttribution {
  value: Attribution;
  /** When the click (or the first tag, if there is no click) was captured. */
  t: number;
}

export function hasClickId(a: Attribution): boolean {
  return Boolean(a.gclid || a.gbraid || a.wbraid);
}

/**
 * What to keep after a new landing. A new click id replaces the stored one.
 * Tags without a click id never overwrite a click id already stored, so a
 * later organic visit cannot wipe the ad click.
 */
export function nextAttribution(
  prev: StoredAttribution | null,
  incoming: Attribution,
  now: number,
): StoredAttribution | null {
  if (Object.keys(incoming).length === 0) return prev;
  if (hasClickId(incoming)) return { value: incoming, t: now };
  if (prev && hasClickId(prev.value)) return prev;
  return {
    value: {
      ...(prev?.value ?? {}),
      ...incoming,
      landing_page: incoming.landing_page ?? prev?.value.landing_page,
    },
    t: prev?.t ?? now,
  };
}

/**
 * Header or cookie payload → attribution, or empty when it is missing,
 * malformed, or older than 90 days. A payload with no `t` is the legacy
 * sessionStorage value (no expiry was stored); it is accepted.
 */
export function attributionFromStored(input: unknown, now = Date.now()): Attribution {
  if (!input || typeof input !== "object") return {};
  const t = (input as { t?: unknown }).t;
  if (typeof t === "number") {
    if (!Number.isFinite(t) || now - t > ATTRIBUTION_TTL_MS || t > now + FUTURE_SKEW_MS) return {};
  } else if (t !== undefined) {
    return {};
  }
  return sanitizeAttribution(input);
}

function parseStored(raw: string | null, now: number): StoredAttribution | null {
  if (!raw) return null;
  try {
    const input = JSON.parse(raw) as unknown;
    const value = attributionFromStored(input, now);
    if (Object.keys(value).length === 0) return null;
    const t = (input as { t?: unknown }).t;
    return { value, t: typeof t === "number" ? t : now };
  } catch {
    return null;
  }
}

/** Click-bearing record wins; otherwise the newest one. */
export function chooseStored(candidates: StoredAttribution[]): StoredAttribution | null {
  const clicks = candidates.filter((c) => hasClickId(c.value));
  const pool = clicks.length > 0 ? clicks : candidates;
  if (pool.length === 0) return null;
  return pool.reduce((best, c) => (c.t >= best.t ? c : best));
}

/**
 * Server side: keep only the known keys, as short plain tokens. Click ids are
 * URL-safe base64-ish strings; UTM values are free text set by us in the ad
 * account, so they are length-capped rather than pattern-checked.
 */
export function sanitizeAttribution(input: unknown): Attribution {
  if (!input || typeof input !== "object") return {};
  const src = input as Record<string, unknown>;
  const out: Attribution = {};
  for (const k of [...ATTRIBUTION_KEYS, "landing_page"] as const) {
    const v = src[k];
    if (typeof v !== "string") continue;
    const s = v.trim().slice(0, 200);
    if (!s) continue;
    if ((k === "gclid" || k === "gbraid" || k === "wbraid") && !/^[A-Za-z0-9_\-.]+$/.test(s)) continue;
    if (k === "landing_page" && !s.startsWith("/")) continue;
    out[k] = s;
  }
  return out;
}

/**
 * The request's click id. The header wins when it already carries one (the
 * current page sent its best copy). Otherwise the first-party cookie, which
 * is present on a same-origin download even in a tab whose sessionStorage
 * never saw the landing URL.
 */
export function chooseAttribution(primary: Attribution, fallback: Attribution): Attribution {
  if (hasClickId(primary)) return primary;
  if (hasClickId(fallback)) return fallback;
  if (Object.keys(primary).length > 0) return primary;
  return fallback;
}

/* ---------- browser storage ---------- */

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  for (const part of document.cookie.split("; ")) {
    const i = part.indexOf("=");
    if (i === -1 || part.slice(0, i) !== name) continue;
    try {
      return decodeURIComponent(part.slice(i + 1));
    } catch {
      return null;
    }
  }
  return null;
}

function writeCookie(json: string, t: number, now: number) {
  const remain = Math.max(1, Math.ceil((t + ATTRIBUTION_TTL_MS - now) / 1000));
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${ATTRIBUTION_COOKIE}=${encodeURIComponent(json)}; Path=/; Max-Age=${remain}; SameSite=Lax${secure}`;
}

function clearCookie() {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${ATTRIBUTION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}

function webStore(kind: "localStorage" | "sessionStorage"): Storage | null {
  try {
    return window[kind];
  } catch {
    return null;
  }
}

function storageGet(store: Storage | null): string | null {
  if (!store) return null;
  try {
    return store.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function storageSet(store: Storage | null, json: string) {
  if (!store) return;
  try {
    store.setItem(STORAGE_KEY, json);
  } catch {
    // Private mode or blocked storage: the other copies may still hold it.
  }
}

function storageDrop(store: Storage | null) {
  if (!store) return;
  try {
    store.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

function readBest(now: number): StoredAttribution | null {
  const candidates: StoredAttribution[] = [];
  const localStore = webStore("localStorage");
  const sessionStore = webStore("sessionStorage");
  const cookie = readCookie(ATTRIBUTION_COOKIE);
  const local = storageGet(localStore);
  const session = storageGet(sessionStore);
  for (const raw of [cookie, local, session]) {
    const parsed = parseStored(raw, now);
    if (parsed) candidates.push(parsed);
  }
  // An expired or corrupt copy must not linger and win a later read.
  const best = chooseStored(candidates);
  if (!best) {
    if (cookie) clearCookie();
    if (local) storageDrop(localStore);
    if (session) storageDrop(sessionStore);
    return null;
  }
  return best;
}

function persist(stored: StoredAttribution, now: number) {
  const json = JSON.stringify({ ...stored.value, t: stored.t });
  storageSet(webStore("sessionStorage"), json);
  storageSet(webStore("localStorage"), json);
  try {
    writeCookie(json, stored.t, now);
  } catch {
    // Storage copies still cover this tab and, via localStorage, other tabs.
  }
}

/**
 * Read the ad parameters off the current URL and remember them.
 * A page with no parameters still promotes a copy this tab already has
 * (the legacy sessionStorage value) into the cookie and localStorage, so
 * a confirmation link opened afterwards can read it.
 */
export function captureAttribution() {
  if (typeof window === "undefined") return;
  const now = Date.now();
  const params = new URLSearchParams(window.location.search);
  const found: Attribution = {};
  for (const k of ATTRIBUTION_KEYS) {
    const v = params.get(k);
    if (v) found[k] = v.slice(0, 200);
  }
  if (Object.keys(found).length === 0) {
    const existing = readBest(now);
    if (existing) persist(existing, now);
    return;
  }
  // Path only: the query string is what we just parsed, and may carry more.
  found.landing_page = window.location.pathname.slice(0, 200);
  const next = nextAttribution(readBest(now), sanitizeAttribution(found), now);
  if (next) persist(next, now);
}

export function readAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  const now = Date.now();
  const best = readBest(now);
  if (!best) return {};
  persist(best, now);
  return best.value;
}

/* ---------- free tools: the download request carries it in a header ---------- */

export const ATTRIBUTION_HEADER = "x-tavnit-attribution";

/**
 * Browser side: headers for a free tool's download request. Empty for visitors
 * who did not arrive from an ad. URI-encoded because UTM values are free text
 * and header values must be Latin-1.
 */
export function attributionHeaders(): Record<string, string> {
  const a = readAttribution();
  if (Object.keys(a).length === 0) return {};
  return { [ATTRIBUTION_HEADER]: encodeURIComponent(JSON.stringify(a)) };
}

function cookieFromRequest(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i === -1 || part.slice(0, i).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(i + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

function attributionFromHeader(raw: string | null): Attribution {
  if (!raw || raw.length > 4000) return {};
  try {
    return attributionFromStored(JSON.parse(decodeURIComponent(raw)));
  } catch {
    return {};
  }
}

function attributionFromCookieHeader(request: Request): Attribution {
  const raw = cookieFromRequest(request, ATTRIBUTION_COOKIE);
  if (!raw || raw.length > 4000) return {};
  try {
    return attributionFromStored(JSON.parse(raw));
  } catch {
    return {};
  }
}

/** Server side: the sanitized attribution a download request came with, if any. */
export function attributionFromRequest(request: Request): Attribution {
  return chooseAttribution(attributionFromHeader(request.headers.get(ATTRIBUTION_HEADER)), attributionFromCookieHeader(request));
}
