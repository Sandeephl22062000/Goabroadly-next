/** @type {import('next').NextConfig} */
const nextConfig = {
  // every service now lives on /services and every visa on /visa-types; old links keep working
  async redirects() {
    return [
      { source: "/services/:slug", destination: "/services#:slug", permanent: true },
      { source: "/visa-types/:slug", destination: "/visa-types#:slug", permanent: true },
    ];
  },
};
export default nextConfig;
