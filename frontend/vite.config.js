import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { host: true }, // lets your phone open the dev server on the same Wi-Fi
  test: { environment: "jsdom" },
});
