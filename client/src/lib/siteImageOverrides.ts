import { collection, deleteDoc, doc, getDoc, getDocs, getFirestore, query, setDoc, where } from "firebase/firestore";
import { getFirebaseApp } from "./firebase-api";

const STORAGE_KEY = "vanir_site_image_overrides_v1";
const FIRESTORE_DOC_ID = "media_image_overrides";

export interface SiteImageEntry {
  key: string;
  label: string;
  category: string;
}

export const SITE_IMAGE_CATALOG: SiteImageEntry[] = [
  { key: "/logo-vanir-v2.png", label: "Main Logo (Vanir Gold)", category: "Branding" },
  { key: "/The_Nile_River_at_Cairo.jpg", label: "Hero Background (Nile at Cairo)", category: "Hero" },
  { key: "/images/hero-egyptian.jpg", label: "Hero OG / Banner Image", category: "Hero" },
  { key: "/images/hotels-real/caimn-view-0063-hor-clsc.webp", label: "Mena House / Pyramids View Hotel", category: "Hotels" },
  { key: "/images/hotels-real/burj_al_arab.jpg", label: "Burj Al Arab Jumeirah (Dubai)", category: "Hotels" },
  { key: "/images/hotels-real/luxury_villa_pool.jpg", label: "Atlantis The Royal / Luxury Villa", category: "Hotels" },
  { key: "/images/hotels-real/luxury_hotel_suite.jpg", label: "Luxury Presidential Suite", category: "Hotels" },
  { key: "/images/hotels-real/cairo_marriott.jpg", label: "Cairo Marriott Palace", category: "Hotels" },
  { key: "/images/hotels-real/winter_palace_luxor.jpg", label: "Winter Palace Luxor", category: "Hotels" },
  { key: "/images/hotels-real/ritz_paris.jpg", label: "Ritz Paris", category: "Hotels" },
  { key: "/images/hotels-real/luxury_chalet_beach.jpg", label: "Luxury Beach Chalet", category: "Hotels" },
  { key: "/images/Regent-Seven-Seas-Voyager.jpg", label: "Luxury Cruise / Yacht Exterior", category: "Yachts & Cruises" },
  { key: "/images/Regent-Seven-Seas-Voyager-Pool-Deck.jpg", label: "Yacht Pool Deck", category: "Yachts & Cruises" },
  { key: "/images/Regent-Seven-Seas-Voyager-Horizon-Lounge.jpg", label: "Yacht Horizon Lounge", category: "Yachts & Cruises" },
  { key: "/images/Specials-nile-river-fanack-Flickr_1024px-1-950x450.jpg", label: "Nile River Cruise Banner", category: "Yachts & Cruises" },
  { key: "/images/about/about_history.jpg", label: "About Us — Heritage", category: "About" },
  { key: "/images/about/about_mission.jpg", label: "About Us — Mission", category: "About" },
  { key: "/images/about/about_global_network.jpg", label: "About Us — Global Network", category: "About" },
  { key: "/images/about/about_customer_care.jpg", label: "About Us — VIP Care", category: "About" },
];

let cachedOverrides: Record<string, string> = {};
let observerInstalled = false;

function readLocalCache(): Record<string, string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalCache(map: Record<string, string>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

function normalizePath(src: string): string {
  if (!src) return "";
  try {
    if (src.startsWith("http://") || src.startsWith("https://")) {
      const u = new URL(src);
      if (u.origin === window.location.origin) return u.pathname;
      return src;
    }
  } catch {}
  return src;
}

function applyOverrideToImg(img: HTMLImageElement) {
  if (img.dataset.noOverride === "true") return;
  const currentAttr = img.getAttribute("src") || "";
  if (!currentAttr || currentAttr.startsWith("data:")) return;

  const orig = img.dataset.vanirOrigSrc || normalizePath(currentAttr);
  if (!img.dataset.vanirOrigSrc) {
    img.dataset.vanirOrigSrc = orig;
  }

  const replacement = cachedOverrides[orig] || cachedOverrides[currentAttr];
  if (replacement && img.getAttribute("src") !== replacement) {
    img.src = replacement;
  } else if (!replacement && img.dataset.vanirOrigSrc && img.getAttribute("src") !== img.dataset.vanirOrigSrc && currentAttr !== img.dataset.vanirOrigSrc) {
    img.src = img.dataset.vanirOrigSrc;
  }
}

function applyOverrideToBg(el: HTMLElement) {
  const bg = el.style?.backgroundImage;
  if (!bg || !bg.includes("url(")) return;
  const m = bg.match(/url\(["']?([^"')]+)["']?\)/);
  if (!m) return;
  const currentUrl = m[1];
  const orig = el.dataset.vanirOrigBg || normalizePath(currentUrl);
  if (!el.dataset.vanirOrigBg) {
    el.dataset.vanirOrigBg = orig;
  }
  const replacement = cachedOverrides[orig] || cachedOverrides[currentUrl];
  if (replacement && currentUrl !== replacement) {
    el.style.backgroundImage = `url("${replacement}")`;
  } else if (!replacement && el.dataset.vanirOrigBg && currentUrl !== el.dataset.vanirOrigBg) {
    el.style.backgroundImage = `url("${el.dataset.vanirOrigBg}")`;
  }
}

export function applyAllSiteImageOverrides() {
  if (typeof document === "undefined") return;
  document.querySelectorAll("img").forEach((el) => applyOverrideToImg(el as HTMLImageElement));
  document.querySelectorAll<HTMLElement>("[style*='background-image']").forEach((el) => applyOverrideToBg(el));
}

export function getSiteImageOverrides(): Record<string, string> {
  if (Object.keys(cachedOverrides).length === 0) {
    cachedOverrides = readLocalCache();
  }
  return { ...cachedOverrides };
}

function hashKey(str: string): string {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `media_img_${(h >>> 0).toString(36)}`;
}

export async function fetchSiteImageOverrides(): Promise<Record<string, string>> {
  cachedOverrides = readLocalCache();
  try {
    const db = getFirestore(getFirebaseApp());
    const nextMap: Record<string, string> = {};

    // 1. Legacy single-doc format (if small)
    try {
      const snap = await getDoc(doc(db, "site_settings", FIRESTORE_DOC_ID));
      if (snap.exists()) {
        const raw = snap.data()?.value;
        const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
        if (parsed && typeof parsed === "object") {
          Object.assign(nextMap, parsed);
        }
      }
    } catch {}

    // 2. Per-image documents (never hits 1MB Firestore limit)
    const qSnap = await getDocs(
      query(collection(db, "site_settings"), where("category", "==", "media_override"))
    );
    qSnap.forEach((d) => {
      const data = d.data();
      if (data?.origKey && data?.value) {
        nextMap[String(data.origKey)] = String(data.value);
      }
    });

    if (Object.keys(nextMap).length > 0) {
      cachedOverrides = nextMap;
      writeLocalCache(nextMap);
    }
  } catch {}
  applyAllSiteImageOverrides();
  return { ...cachedOverrides };
}

export async function saveSiteImageOverrideSingle(origKey: string, newUrl: string): Promise<Record<string, string>> {
  const next = { ...cachedOverrides };
  const docId = hashKey(origKey);
  const db = getFirestore(getFirebaseApp());

  if (!newUrl.trim()) {
    delete next[origKey];
    await deleteDoc(doc(db, "site_settings", docId)).catch(() => {});
  } else {
    next[origKey] = newUrl.trim();
    await setDoc(
      doc(db, "site_settings", docId),
      {
        category: "media_override",
        key: docId,
        origKey,
        value: newUrl.trim(),
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  }

  cachedOverrides = next;
  writeLocalCache(cachedOverrides);
  applyAllSiteImageOverrides();
  return { ...cachedOverrides };
}

export async function saveSiteImageOverrides(nextMap: Record<string, string>): Promise<void> {
  const prev = { ...cachedOverrides };
  cachedOverrides = { ...nextMap };
  writeLocalCache(cachedOverrides);
  applyAllSiteImageOverrides();
  const db = getFirestore(getFirebaseApp());

  const allKeys = new Set([...Object.keys(prev), ...Object.keys(nextMap)]);
  for (const k of Array.from(allKeys)) {
    if (prev[k] !== nextMap[k]) {
      const docId = hashKey(k);
      if (!nextMap[k]) {
        await deleteDoc(doc(db, "site_settings", docId)).catch(() => {});
      } else {
        await setDoc(
          doc(db, "site_settings", docId),
          {
            category: "media_override",
            key: docId,
            origKey: k,
            value: nextMap[k],
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      }
    }
  }
}

export function initSiteImageOverrides() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  cachedOverrides = readLocalCache();
  applyAllSiteImageOverrides();

  if (!observerInstalled) {
    observerInstalled = true;
    const observer = new MutationObserver((mutations) => {
      if (Object.keys(cachedOverrides).length === 0) return;
      for (const m of mutations) {
        if (m.type === "childList") {
          m.addedNodes.forEach((node) => {
            if (node instanceof HTMLImageElement) {
              applyOverrideToImg(node);
            } else if (node instanceof HTMLElement) {
              applyOverrideToBg(node);
              node.querySelectorAll("img").forEach((img) => applyOverrideToImg(img as HTMLImageElement));
              node.querySelectorAll<HTMLElement>("[style*='background-image']").forEach((el) => applyOverrideToBg(el));
            }
          });
        } else if (m.type === "attributes" && m.target instanceof HTMLImageElement && m.attributeName === "src") {
          applyOverrideToImg(m.target);
        }
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["src"],
    });
  }

  // Sync latest overrides from Firestore in background
  fetchSiteImageOverrides().catch(() => {});
}
