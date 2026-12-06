/** @type {import('next').NextConfig} */
const nextConfig = {
  // every service now lives on /services; old links keep working
  async redirects() {
    return [{ source: "/services/:slug", destination: "/services#:slug", permanent: true }];
  },
};
export default nextConfig;
