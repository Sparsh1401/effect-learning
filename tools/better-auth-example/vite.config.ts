import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  root: ".",
  publicDir: "public",
  server: {
    port: 5173,
    proxy: {
      // All API routes go to the single Effect server
      "/api": {
        target: "http://localhost:4000",
        changeOrigin: true
      }
    }
  }
})
