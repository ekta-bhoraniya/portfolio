import { defineConfig } from 'astro/config';

export default defineConfig({
  // the new design used to live at /home-2; keep old links working
  redirects: { '/home-2': '/' },
});
