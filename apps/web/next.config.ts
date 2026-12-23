import type { NextConfig } from "next";
const config: NextConfig = {
  transpilePackages: ["@drapemind/ai", "@drapemind/api-client", "@drapemind/database", "@drapemind/design-tokens", "@drapemind/recommendation-engine", "@drapemind/shared-types", "@drapemind/utilities", "@drapemind/validation"],
  poweredByHeader: false,
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(self)" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
    ],
  }],
};
export default config;
