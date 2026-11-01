import { defineConfig } from "vite";

export default defineConfig({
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
