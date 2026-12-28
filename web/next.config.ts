import path from 'node:path';
import type { NextConfig } from 'next';

const config: NextConfig = {
  // Self-contained server output keeps the Docker image small.
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '..'),
};

export default config;
