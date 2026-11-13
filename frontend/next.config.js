/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",

  // The dev server's gzip holds a proxied answer stream back until it ends, so compression
  // is off in development (production calls the API directly).
  compress: process.env.NODE_ENV !== "development",

  // Local development only: the production API does not allow localhost in CORS, so
  // DEV_API_PROXY with NEXT_PUBLIC_API_URL=/backend routes API calls through the dev server.
  async rewrites() {
    const target = process.env.DEV_API_PROXY;
    if (process.env.NODE_ENV !== "development" || !target) return [];
    return [{ source: "/backend/:path*", destination: `${target}/:path*` }];
  },
  // The API can take close to a minute to wake up; the default proxy timeout is 30 s.
  experimental: { proxyTimeout: 120_000 },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // Prevent MIME-type sniffing
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Prevent clickjacking — only allow same-origin framing
          { key: "X-Frame-Options", value: "DENY" },
          // Force HTTPS for 1 year (includeSubDomains)
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          // Block XSS in older browsers
          { key: "X-XSS-Protection", value: "1; mode=block" },
          // Control referrer information sent with requests
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Restrict browser features (camera, mic, geolocation, etc.)
          {
            key: "Permissions-Policy",
            value:
              // Microphone stays allowed for this origin: voice input needs it.
              "camera=(), microphone=(self), geolocation=(), interest-cohort=()",
          },
          // Content Security Policy — allow only trusted sources
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: blob: https:",
              "connect-src 'self' https://*.supabase.co https://*.onrender.com",
              "frame-ancestors 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "object-src 'none'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
