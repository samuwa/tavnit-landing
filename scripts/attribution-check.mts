// Pure checks for ad-click attribution (no browser, no network).
// Run: node --experimental-strip-types scripts/attribution-check.mts
import {
  ATTRIBUTION_COOKIE,
  ATTRIBUTION_HEADER,
  ATTRIBUTION_TTL_MS,
  attributionFromRequest,
  attributionFromStored,
  chooseAttribution,
  chooseStored,
  hasClickId,
  nextAttribution,
  sanitizeAttribution,
} from "../src/lib/attribution.ts";

let failed = 0;
function check(cond: boolean, message: string) {
  if (cond) return;
  failed += 1;
  console.error("FAIL:", message);
}

const NOW = Date.parse("2026-12-06T17:00:00Z");
const GCLID = "Cj0KCQiA8aTYBhExampleClickId";
const GBRAID = "0AAAABFKgsHXexamplebraid";
const LANDING = "/es/herramientas/extractor-a-la-medida";

// A later visit with only a UTM must not wipe a stored click.
const kept = nextAttribution(
  { value: { gclid: GCLID, gbraid: GBRAID, landing_page: LANDING }, t: NOW - 1000 },
  { utm_source: "chatgpt.com", landing_page: "/tools/compare-supplier-quotes" },
  NOW,
);
check(kept?.value.gclid === GCLID && kept.value.gbraid === GBRAID, "utm visit keeps the click id");
check(kept?.value.landing_page === LANDING, "utm visit keeps the original landing page");
check(kept?.t === NOW - 1000, "utm visit does not refresh the 90-day clock");

// A new click replaces the previous one.
const replaced = nextAttribution(
  { value: { gclid: "old", landing_page: "/old" }, t: NOW - 5000 },
  { gclid: GCLID, landing_page: LANDING },
  NOW,
);
check(replaced?.value.gclid === GCLID && replaced.value.landing_page === LANDING, "new click replaces");
check(!replaced?.value.gclid?.includes("old") && replaced?.t === NOW, "new click resets the clock");

// First touch with only UTMs is stored.
const utmOnly = nextAttribution(null, { utm_source: "chatgpt.com", landing_page: "/tools/compare-supplier-quotes" }, NOW);
check(utmOnly?.value.utm_source === "chatgpt.com" && !hasClickId(utmOnly.value), "utm-only first touch is kept");

// Expiry and garbage.
check(attributionFromStored({ gclid: GCLID, t: NOW - ATTRIBUTION_TTL_MS - 1 }, NOW).gclid === undefined, "expired click is dropped");
check(attributionFromStored({ gclid: GCLID, t: NOW }, NOW).gclid === GCLID, "fresh click is kept");
check(attributionFromStored({ gclid: GCLID }, NOW).gclid === GCLID, "legacy value without a timestamp is kept");
check(attributionFromStored({ gclid: "not a click id!", t: NOW }, NOW).gclid === undefined, "click id with a space is rejected");
check(attributionFromStored({ gclid: GCLID, t: NOW + 120_000 }, NOW).gclid === undefined, "future timestamp is rejected");
check(sanitizeAttribution({ landing_page: "https://evil.example" }).landing_page === undefined, "off-site landing page is rejected");

// Newest click wins when several copies disagree.
const picked = chooseStored([
  { value: { gclid: "older" }, t: NOW - 10_000 },
  { value: { utm_source: "newsletter" }, t: NOW },
  { value: { gclid: GCLID, gbraid: GBRAID }, t: NOW - 1000 },
]);
check(picked?.value.gclid === GCLID && picked.value.gbraid === GBRAID, "click copy beats a newer utm-only copy");

// The download request: header click wins; cookie covers an empty header.
function cookie(value: unknown): string {
  return `${ATTRIBUTION_COOKIE}=${encodeURIComponent(JSON.stringify(value))}`;
}
const fromCookie = attributionFromRequest(
  new Request("https://www.tavnit.io/api/lite/runs/x/download", {
    headers: { cookie: `tavnit_lite_sid=abc; ${cookie({ gclid: GCLID, gbraid: GBRAID, landing_page: LANDING, t: NOW })}` },
  }),
);
check(fromCookie.gclid === GCLID && fromCookie.gbraid === GBRAID && fromCookie.landing_page === LANDING, "cookie is read when the header is absent");

const headerWins = attributionFromRequest(
  new Request("https://www.tavnit.io/api/lite/runs/x/download", {
    headers: {
      [ATTRIBUTION_HEADER]: encodeURIComponent(JSON.stringify({ gclid: "from-header", landing_page: LANDING })),
      cookie: cookie({ gclid: "from-cookie", t: NOW }),
    },
  }),
);
check(headerWins.gclid === "from-header", "header click id wins over the cookie");

const cookieSavesClick = attributionFromRequest(
  new Request("https://www.tavnit.io/api/lite/runs/x/download", {
    headers: {
      [ATTRIBUTION_HEADER]: encodeURIComponent(JSON.stringify({ utm_source: "chatgpt.com" })),
      cookie: cookie({ gclid: GCLID, landing_page: LANDING, t: NOW }),
    },
  }),
);
check(cookieSavesClick.gclid === GCLID && cookieSavesClick.utm_source === undefined, "cookie click id wins over a header that lost it");

const expiredCookie = attributionFromRequest(
  new Request("https://www.tavnit.io/api/lite/runs/x/download", {
    headers: { cookie: cookie({ gclid: GCLID, t: NOW - ATTRIBUTION_TTL_MS - 5_000 }) },
  }),
);
check(!hasClickId(expiredCookie), "expired cookie is not stamped on the lead");

check(
  chooseAttribution({ utm_source: "google" }, {}).utm_source === "google",
  "utm-only header is kept when the cookie is empty",
);

if (failed > 0) {
  console.error(`${failed} check(s) failed`);
  process.exit(1);
}
console.log("attribution checks ok");
