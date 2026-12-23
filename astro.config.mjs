import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import mdx from '@astrojs/mdx';

export default defineConfig({
  site: 'https://chatquill.dev',
  // Emit /skills.html instead of /skills/index.html so the host serves /skills without a redirect
  build: { format: 'file' },
  vite: {
    build: {
      // The game page carries its CSS inside the HTML, so it can never show unstyled when a
      // stylesheet request fails or an older copy of the page asks for a file that is gone.
      assetsInlineLimit: (file) => (/cartographer\.[^/]*\.css$/.test(file) ? true : undefined),
    },
  },
  integrations: [
    tailwind({ applyBaseStyles: false }),
    mdx(),
  ],
  markdown: {
    shikiConfig: {
      theme: 'github-dark-dimmed',
      wrap: false,
    },
  },
});
