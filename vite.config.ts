import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      input: { main: "index.html", prologue: "the-others-return.html", wolves: "wolves-of-winterfell.html", secrets: "winterfell-secrets.html" }
    }
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    watch: { ignored: ["**/.local-reference/**", "**/reference-roms/**"] },
    fs: {
      // Keep Vite's default denials alongside private research inputs.
      deny: [".env", ".env.*", "*.{crt,pem,key,p12,pfx,cer,der}", ".npmrc", ".yarnrc.yml", "**/.git/**", "**/.local-reference/**", "**/reference-roms/**"]
    }
  }
});
