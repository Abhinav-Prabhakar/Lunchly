import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/dashboard", destination: "/", permanent: true },
      { source: "/analysis", destination: "/", permanent: true },
      { source: "/planning", destination: "/plan", permanent: true },
      { source: "/swaps", destination: "/plan", permanent: true },
      { source: "/store", destination: "/plan", permanent: true },
      { source: "/logistics", destination: "/plan", permanent: true },
      { source: "/fridge", destination: "/plan", permanent: true },
      { source: "/trends", destination: "/history", permanent: true },
      { source: "/caregiver", destination: "/history", permanent: true },
      { source: "/lab", destination: "/", permanent: true },
      { source: "/welcome", destination: "/", permanent: true },
    ];
  },
};

export default nextConfig;
