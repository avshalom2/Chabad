/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  reactCompiler: true,
  serverExternalPackages: ['pdfjs-dist'],
  outputFileTracingIncludes: {
    '/api/weekly-prayers/share-image': ['./public/fonts/Assistant.ttf', './public/fonts/prayer-fonts.conf'],
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ] }];
  },
  async rewrites() {
    return {
      beforeFiles: [{
        source: '/uploads/holidays/rosh-hashanah-step-by-step.pdf',
        destination: '/api/holidays/rosh-hashanah/guide',
      }],
    };
  },
};

export default nextConfig;
