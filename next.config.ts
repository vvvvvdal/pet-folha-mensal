import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Version baked into the page, compared with /api/version to warn tabs left open on an old build.
  env: {
    NEXT_PUBLIC_BUILD_VERSION: process.env.VERCEL_GIT_COMMIT_SHA || "dev",
  },
};

export default nextConfig;
