import { defineConfig } from 'vite';

// Classic single-file JS output works even when opened directly from disk.
export default defineConfig({
  base: './',
  build: {
    target: 'chrome110',
    modulePreload: false,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
  },
  plugins: [{
    name: 'classic-wallpaper-entry',
    enforce: 'post',
    transformIndexHtml: { order: 'post', handler(html, ctx) {
      return ctx.bundle ? html.replace(/<script type="module" crossorigin src=/g, '<script defer src=') : html;
    } },
  }],
});
