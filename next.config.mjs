/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['pptxgenjs', 'docx', 'mammoth', 'xlsx', 'jspdf'],
  webpack: (config) => {
    config.resolve.alias.canvas = false;
    return config;
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
