import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // Bind IPv4 (127.0.0.1) as well as IPv6  on Windows Vite otherwise binds
    // only [::1], and Chrome's "localhost" -> 127.0.0.1 gets connection refused.
    host: "127.0.0.1",
    port: 5180,
  },
});
