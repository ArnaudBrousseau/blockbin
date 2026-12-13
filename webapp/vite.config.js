import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Keep the CRA-era variable names in `.env` working. Only variables with this
  // prefix are exposed to the client bundle (via `import.meta.env`).
  envPrefix: 'REACT_APP_',
  build: {
    // `bin/deploy-webapp` rsyncs this directory to the server.
    outDir: 'build',
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/setupTests.js'],
  },
});
