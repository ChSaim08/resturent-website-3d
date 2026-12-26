import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The badge would sit on top of the floating phone bar.
  devIndicators: false,
  // Lets a phone on the same Wi-Fi open the preview. Update it if this Mac gets a new address.
  allowedDevOrigins: ["10.235.194.216"],
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
