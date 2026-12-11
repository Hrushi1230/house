import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['three', 'three-gpu-pathtracer', 'three-mesh-bvh'],
};

export default nextConfig;
