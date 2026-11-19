// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  // TODO(user): replace with the final custom domain (or the *.pages.dev URL) once chosen.
  site: 'https://example.com',
  vite: {
    plugins: [tailwindcss()]
  }
});