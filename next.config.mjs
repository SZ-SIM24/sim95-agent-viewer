/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/api/snapshot": ["./data.enc.json", "./data.team.enc.json", "./data.json"]
  }
};

export default nextConfig;
