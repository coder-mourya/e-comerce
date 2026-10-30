import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/",
        destination: "/website-admin",
        permanent: false,
      },
      {
        source: "/dashboard",
        destination: "/website-admin",
        permanent: false,
      },
      {
        source: "/dashboard/:path*",
        destination: "/website-admin",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
