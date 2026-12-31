import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

export default function nextConfig(phase: string): NextConfig {
  const imageDirectory = process.env.DEI_R2_DEV_IMAGE_DIRECTORY;
  const imagePrefixes = process.env.DEI_R2_DEV_IMAGE_PREFIXES;
  const devImages = phase === PHASE_DEVELOPMENT_SERVER && imageDirectory && imagePrefixes;
  return {
    output: phase === PHASE_DEVELOPMENT_SERVER ? undefined : 'export',
    trailingSlash: true,
    turbopack: { root: process.cwd() },
    ...(devImages ? {
      async rewrites() {
        const prefixes = JSON.parse(imagePrefixes) as string[];
        return prefixes.map((prefix) => {
          const path = prefix.endsWith('/') ? `${prefix}:file*` : prefix;
          return { source: `/${path}`, destination: `/r2-dev-images/${imageDirectory}/${path}` };
        });
      },
    } : {}),
  };
};
