import { defineConfig } from 'vite';

function createWatchOptions() {
  return {
    // Disable native fsevents watcher to avoid Node 24 incompatibility.
    useFsEvents: false,
    // Opt-in polling by setting VITE_USE_POLLING=true when launching dev server.
    usePolling: process.env.VITE_USE_POLLING === 'true',
    interval: 1000,
  };
}

export default defineConfig({
  server: {
    watch: createWatchOptions(),
  },
  preview: {
    watch: createWatchOptions(),
  },
});
