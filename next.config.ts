import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: false,
  outputFileTracingIncludes: {
    "/make-a-request": ["./content/redesign/make-a-request.html"],
  },
  images: {
    // Keep FPX photography crisp while avoiding the q=90 payload penalty flagged by Lighthouse.
    // Individual LCP imagery can opt into 82; content photography uses 80.
    qualities: [55, 60, 70, 75, 80],
  },
  async rewrites() {
    return [{ source: "/", destination: "/george-seamless.html" }];
  },
  async redirects() {
    return [
      { source: "/beat-my-quote", destination: "/make-a-request", statusCode: 301 },
      { source: "/login", destination: "https://app.fpx.nz/sign-in", statusCode: 301 },
      { source: "/sign-up", destination: "/open-a-trade-account", statusCode: 301 },
      { source: "/fpx-intelligence", destination: "/industry-insights", statusCode: 301 },
      { source: "/insights", destination: "/industry-insights", statusCode: 301 },
      { source: "/timber-range", destination: "/timber", statusCode: 301 },
      { source: "/fpx-sourcing", destination: "/how-fpx-works", statusCode: 301 },
      { source: "/about", destination: "/about-us", statusCode: 301 },
      { source: "/who-we-supply", destination: "/our-customers", permanent: true },
      { source: "/george-mockup.html", destination: "/", permanent: true },
      { source: "/faq", destination: "/frequently-asked-questions", permanent: true },
      { source: "/homepage-copy", destination: "/", permanent: true },
      { source: "/procurement-and-sales-team", destination: "/our-customers", permanent: true },
      { source: "/inventory-management-system", destination: "/our-customers", permanent: true },
      { source: "/pruned-and-unpruned-radiata-pine", destination: "/timber-growth-rings", permanent: true },
      { source: "/about-us-3", destination: "/about-us", permanent: true },
      { source: "/our-services", destination: "/how-fpx-works", permanent: true },
      { source: "/our-services-3", destination: "/how-fpx-works", permanent: true },
      { source: "/contact-us-3", destination: "/contact-us", permanent: true },
      { source: "/our-customers-3", destination: "/our-customers", permanent: true },
      { source: "/timber-buyers-and-contractors", destination: "/our-customers", permanent: true },
      { source: "/builders-and-contractors", destination: "/our-customers", permanent: true },
      { source: "/merchants-and-distributors", destination: "/our-customers", permanent: true },
      { source: "/other-timber-business", destination: "/our-customers", permanent: true },
      { source: "/other-timber-businesses", destination: "/our-customers", permanent: true },
      { source: "/sawmills-and-primary-processors", destination: "/our-customers", permanent: true },
      { source: "/fpx-operations", destination: "/how-fpx-works", permanent: true },
      { source: "/marketplace", destination: "/how-fpx-works", permanent: true },
      { source: "/request-a-demo", destination: "/contact-us", permanent: true },
      { source: "/request-list", destination: "/?request=1", permanent: true },
      { source: "/special-reports/the-science-of-kiln-drying-radiata-pine", destination: "/the-science-of-kiln-drying", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/saw-point-admin",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
        ],
      },
      {
        source: "/api/saw-point-admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
        ],
      },
      {
        source: "/",
        headers: [
          { key: "Cache-Control", value: "public, s-maxage=3600, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/products",
        headers: [
          { key: "Cache-Control", value: "public, s-maxage=3600, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/how-fpx-works",
        headers: [
          { key: "Cache-Control", value: "public, s-maxage=3600, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/our-customers",
        headers: [
          { key: "Cache-Control", value: "public, s-maxage=3600, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/about-us",
        headers: [
          { key: "Cache-Control", value: "public, s-maxage=3600, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/about",
        headers: [
          { key: "Cache-Control", value: "public, s-maxage=3600, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/george-seamless.html",
        headers: [
          { key: "Cache-Control", value: "public, s-maxage=3600, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
