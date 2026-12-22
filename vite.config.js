import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Local backend for `npm run dev` (production uses the nginx proxy).
const backendTarget = process.env.BACKEND_URL || "http://localhost:5000";

export default defineConfig({
  plugins: [react()],

  server: {
    host: "0.0.0.0",
    port: Number(process.env.PORT) || 5173,
    allowedHosts: ["cab-service2-4.onrender.com"],

    proxy: {
      "/api": { target: backendTarget, changeOrigin: true },
      "/uploads": { target: backendTarget, changeOrigin: true },
    },
  },

  build: {
    // firebase is ~580 KB on its own; it's a separately cached vendor chunk.
    chunkSizeWarningLimit: 650,
    rolldownOptions: {
      output: {
        // Keep big, rarely-changing libraries in their own cacheable chunks.
        advancedChunks: {
          groups: [
            { name: "firebase", test: /node_modules[\\/](@firebase|firebase)/ },
            { name: "three", test: /node_modules[\\/]three/ },
            { name: "react", test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
});
