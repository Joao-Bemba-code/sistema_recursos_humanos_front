/** @type {import('next').NextConfig} */
var apiUrl = process.env.NODE_ENV === "production"
  ? "https://apikamgest.store"
  : process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/uploads/:path*",
        destination: apiUrl + "/uploads/:path*",
      },
      {
        source: "/api/publico/:path*",
        destination: apiUrl + "/api/publico/:path*",
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/login",
        headers: [
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate" },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
