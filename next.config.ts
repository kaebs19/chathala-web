import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "matchhala.khalafiati.io",
      },
      {
        protocol: "https",
        hostname: "matchhala.chathala.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Private messages and profiles live here — don't let another origin
          // frame the app and trick a signed-in user into clicking through it.
          { key: "X-Frame-Options", value: "DENY" },
          // Stop /profile/{id} and /chats/{id} paths leaking to external sites.
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          // The web client uses none of these today (photo upload is a plain
          // file input and needs no camera grant). Add `self` to an entry when
          // the matching feature actually ships.
          {
            key: "Permissions-Policy",
            // الميكروفون للرسائل الصوتية والموقع لإرسال «موقعي» (المرحلة 3)
            value: "camera=(), microphone=(self), geolocation=(self), payment=()",
          },
          { key: "X-DNS-Prefetch-Control", value: "on" },
        ],
      },
      {
        // Universal Links: Apple's CDN fetches this and expects JSON (the file
        // has no extension, so Next would otherwise serve it as octet-stream).
        source: "/.well-known/apple-app-site-association",
        headers: [
          { key: "Content-Type", value: "application/json" },
          { key: "Cache-Control", value: "public, max-age=3600" },
        ],
      },
      {
        // static logo/icon assets — safe to cache hard, they change with a new filename
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
  async redirects() {
    // صفحات قديمة دُمجت: الطلبات والتطابقات في المحادثات، والخصوصية والإشعارات في الإعدادات
    return [
      // نطاق واحد: www ← chathala.com (301). يُستثنى /.well-known: أبل تجلب
      // apple-app-site-association لكل نطاق مباشرة ولا تقبل تحويلاً (روابط iOS على www)
      {
        source: "/:path((?!\\.well-known/).*)",
        has: [{ type: "host", value: "www.chathala.com" }],
        destination: "https://chathala.com/:path",
        permanent: true,
      },
      { source: "/requests", destination: "/chats", permanent: true },
      { source: "/matches", destination: "/chats", permanent: true },
      { source: "/settings/privacy", destination: "/settings", permanent: true },
      // الإنجليزية تحت /en لكل الصفحات إلا السياسة (رابط App Store Connect = /privacy/en) — /en/privacy كان 404 في Search Console
      { source: "/en/privacy", destination: "/privacy/en", permanent: true },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://127.0.0.1:3000/api/:path*",
      },
    ];
  },
};

export default nextConfig;
