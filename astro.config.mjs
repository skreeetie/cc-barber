import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import { typograf } from './src/lib/typograf-integration.js';
import { devApi } from './src/lib/dev-api.js';

const env = { ...loadEnv('production', process.cwd(), ''), ...process.env };
const host = env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL && `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`);

export default defineConfig({
  site: host || 'http://localhost:4321',
  build: { format: 'file' },
  devToolbar: { enabled: false },
  integrations: [typograf()],
  vite: { plugins: [devApi()] },
});
