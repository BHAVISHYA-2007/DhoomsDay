import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  resolve: { preserveSymlinks: true },
  plugins: [tailwindcss()],
  server: {
    host: "127.0.0.1",
    proxy: {
      "/api": "http://127.0.0.1:4080",
      "/socket.io": { target: "http://127.0.0.1:4080", ws: true },
    },
  },
});
