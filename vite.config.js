
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// MANZILL77 local backend
const backendTarget =
  process.env.BACKEND_URL || "http://127.0.0.1:6001";

export default defineConfig({
  plugins: [react()],

  server: {
    host: "0.0.0.0",
    port: Number(process.env.PORT) || 5173,
    allowedHosts: ["cab-service2-4.onrender.com"],

    proxy: {
      "/api": {
        target: backendTarget,
        changeOrigin: true,
      },
      "/uploads": {
        target: backendTarget,
        changeOrigin: true,
      },
    },
  },

  build: {
    chunkSizeWarningLimit: 650,
    rolldownOptions: {
      output: {
        advancedChunks: {
          groups: [
            {
              name: "firebase",
              test: /node_modules[\/](@firebase|firebase)/,
            },
            {
              name: "three",
              test: /node_modules[\/]three/,
            },
            {
              name: "react",
              test: /node_modules[\/](react|react-dom|react-router|scheduler)[\/]/,
            },
          ],
        },
      },
    },
  },
});
