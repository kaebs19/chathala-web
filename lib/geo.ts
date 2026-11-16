"use client";

import { userAPI } from "@/lib/api";

// موقع المتصفح للاكتشاف (كـ LocationManager في التطبيق): بإذن المستخدم فقط، ولا يُطلب الإذن تلقائياً —
// الطلب من زرّ يضغطه (المتصفحات تحجب/تعاقب طلب الإذن عند فتح الصفحة).
// بعد الموافقة يتحدّث بصمت عند كل فتح، بحدّ أدنى: 30 دقيقة أو ابتعاد 1 كم (distanceFilter في التطبيق).

export type GeoPermission = "granted" | "denied" | "prompt" | "unsupported";

const MIN_INTERVAL_MS = 30 * 60 * 1000;
const MIN_DISTANCE_M = 1000;
const lastKey = (uid: string) => `hala-geo-last:${uid}`;

export async function geoPermission(): Promise<GeoPermission> {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) return "unsupported";
  // Safari القديم بلا Permissions API (أو بلا geolocation فيها) — نعدّه «لم يُسأل»
  try {
    if (!("permissions" in navigator)) return "prompt";
    const s = await navigator.permissions.query({ name: "geolocation" as PermissionName });
    return s.state as GeoPermission;
  } catch {
    return "prompt";
  }
}

function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function position(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 }));
}

export type GeoResult = { ok: true } | { ok: false; reason: "denied" | "unavailable" | "unsupported" | "server"; message: string };

/**
 * يقرأ الموقع ويرسله. force = ضغطة المستخدم (يتجاوز حدّ التكرار، وقد يُظهر نافذة الإذن).
 * بلا force لا يُنادى إلا إن كان الإذن ممنوحاً أصلاً — لا نوافذ مفاجئة.
 */
export async function sendLocation(uid: string, { force = false } = {}): Promise<GeoResult> {
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    return { ok: false, reason: "unsupported", message: "متصفحك لا يدعم تحديد الموقع" };
  }
  let pos: GeolocationPosition;
  try {
    pos = await position();
  } catch (e) {
    const code = (e as GeolocationPositionError)?.code;
    if (code === 1) return { ok: false, reason: "denied", message: "رفضت مشاركة الموقع — يمكنك السماح به من إعدادات المتصفح" };
    return { ok: false, reason: "unavailable", message: "تعذّر تحديد موقعك الآن — حاول مجدداً" };
  }
  const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
  if (!force) {
    try {
      const last = JSON.parse(localStorage.getItem(lastKey(uid)) || "null") as { t: number; lat: number; lng: number } | null;
      if (last && Date.now() - last.t < MIN_INTERVAL_MS && distanceM(last, here) < MIN_DISTANCE_M) return { ok: true };
    } catch { /* تخزين محجوب — نرسل */ }
  }
  const r = await userAPI.updateLocation(here.lat, here.lng, Math.round(pos.coords.accuracy));
  if (!r.success) return { ok: false, reason: "server", message: r.message || "تعذّر حفظ الموقع" };
  try { localStorage.setItem(lastKey(uid), JSON.stringify({ t: Date.now(), ...here })); } catch { /* تخزين محجوب */ }
  return { ok: true };
}

/** عند فتح التطبيق: تحديث صامت إن كان الإذن ممنوحاً من قبل */
export async function refreshLocationIfAllowed(uid: string) {
  if ((await geoPermission()) === "granted") await sendLocation(uid);
}
