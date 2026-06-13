import type { NextConfig } from "next";

// Captured at build time. On Vercel each deploy is a fresh build, so this
// equals the deploy timestamp. NEXT_PUBLIC_ prefix inlines it into the client
// bundle.
const BUILD_TIME = new Date().toISOString();

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_BUILD_TIME: BUILD_TIME,
  },
  images: {
    // Allow images from Imgix and other common sources
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.imgix.net",
      },
      {
        protocol: "https",
        hostname: "i.scdn.co", // Spotify album covers
      },
      {
        protocol: "https",
        hostname: "upload.wikimedia.org", // Wikipedia icons
      },
      {
        protocol: "https",
        hostname: "substackcdn.com", // Substack icons
      },
    ],
  },
};

export default nextConfig;
