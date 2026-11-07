import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { constants } from "node:fs";
import { lstat, open, readFile, realpath } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ENTRY_FILES = new Set(["got-pov.html", "got-game.html"]);
const TOP_LEVEL_FILES = new Set([...ENTRY_FILES, "the-others-return.html", "wolves-of-winterfell.html", "winterfell-secrets.html", "got-visual.html", "README.txt", "CREDITS.txt"]);
const FORBIDDEN_PARTS = new Set(["reference-roms", ".local-reference", ".git", "src", "tools", "node_modules", "verification", ".aws", ".codex", ".agents"]);
const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8",
  ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".svg": "image/svg+xml",
  ".woff": "font/woff", ".woff2": "font/woff2", ".wav": "audio/wav", ".ogg": "audio/ogg", ".mp3": "audio/mpeg"
};
const MAX_FILE_BYTES = 32 * 1024 * 1024;
const MAX_TOTAL_BYTES = 128 * 1024 * 1024;

function requireDemo(condition, message) { if (!condition) throw new Error(message); }

function plainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) &&
    [Object.prototype, null].includes(Object.getPrototypeOf(value));
}

function runtimePath(value) {
  if (typeof value !== "string" || value.length > 240 || !value.length || isAbsolute(value) || /[\\%\x00-\x20:]/.test(value)) return false;
  const parts = value.split("/");
  if (parts.some(part => !/^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(part) || FORBIDDEN_PARTS.has(part.toLowerCase()))) return false;
  if (parts.length === 1) return TOP_LEVEL_FILES.has(value);
  if (!["assets", "licenses"].includes(parts[0])) return false;
  const extension = extname(value).toLowerCase();
  return parts[0] === "licenses" ? [".txt", ".md"].includes(extension) : Object.hasOwn(MIME, extension);
}

/** A manifest chooses only compiled game files, never arbitrary filesystem paths. */
export function validateDemoManifest(value) {
  const keys = plainObject(value) ? Reflect.ownKeys(value) : [];
  requireDemo(plainObject(value) && keys.length >= 2 && keys.length <= 3 &&
    keys.every(key => ["version", "files", "entry"].includes(key)) &&
    Object.hasOwn(value, "version") && Object.hasOwn(value, "files"), "Unsupported demo manifest fields.");
  requireDemo(value.version === 1 && plainObject(value.files), "Unsupported demo manifest format.");
  const entry = Object.hasOwn(value, "entry") ? value.entry : "got-pov.html";
  requireDemo(ENTRY_FILES.has(entry), "The demo manifest entry is unsupported.");
  const names = Reflect.ownKeys(value.files);
  requireDemo(names.length > 0 && names.length <= 512 && names.every(name => typeof name === "string"), "The demo manifest file list is invalid.");
  requireDemo(Object.hasOwn(value.files, entry), "The demo manifest is missing its selected game entry.");
  const files = Object.create(null);
  for (const name of names) {
    requireDemo(runtimePath(name), "The demo manifest contains a forbidden runtime path.");
    requireDemo(typeof value.files[name] === "string" && /^[a-f0-9]{64}$/.test(value.files[name]), "A demo file hash is invalid.");
    files[name] = value.files[name];
  }
  return Object.freeze({ version: 1, ...(Object.hasOwn(value, "entry") ? { entry } : {}), files: Object.freeze(files) });
}

/** Parse before URL normalization so traversal attempts are refused rather than collapsed. */
export function normalizeRequestPath(rawUrl, entry = "got-pov.html") {
  if (!ENTRY_FILES.has(entry)) return null;
  if (typeof rawUrl !== "string" || rawUrl.length > 2048) return null;
  const encodedPath = rawUrl.split(/[?#]/, 1)[0];
  if (!encodedPath.startsWith("/") || encodedPath.startsWith("//") || /[\\\x00]|%2f|%5c|%00/i.test(encodedPath)) return null;
  let pathname;
  try { pathname = decodeURIComponent(encodedPath); } catch { return null; }
  if (pathname === "/") return entry;
  const name = pathname.slice(1);
  return runtimePath(name) ? name : null;
}

/** Hash-verified byte snapshots prevent a later file/symlink replacement from becoming a route. */
export async function verifyDemoFiles(directory, value) {
  const manifest = validateDemoManifest(value);
  const rootInfo = await lstat(directory);
  requireDemo(rootInfo.isDirectory() && !rootInfo.isSymbolicLink(), "The extracted demo folder must be a directory, not a symlink.");
  const root = await realpath(directory);
  const files = new Map(); let total = 0;
  for (const [name, expected] of Object.entries(manifest.files)) {
    const parts = name.split("/"); let location = root;
    for (let index = 0; index < parts.length; index++) {
      location = join(location, parts[index]);
      const info = await lstat(location);
      requireDemo(!info.isSymbolicLink(), "A symlink is not permitted in the demo runtime files.");
      requireDemo(index === parts.length - 1 ? info.isFile() : info.isDirectory(), "A demo runtime path has an invalid file type.");
      if (index === parts.length - 1) requireDemo(info.size <= MAX_FILE_BYTES, "A demo file exceeds the supported size.");
    }
    const resolved = await realpath(location);
    const within = relative(root, resolved);
    requireDemo(within !== ".." && !within.startsWith(`..${sep}`) && !isAbsolute(within), "A demo file resolved outside the extracted folder.");
    const handle = await open(location, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    let data;
    try {
      const info = await handle.stat();
      requireDemo(info.isFile() && info.size <= MAX_FILE_BYTES, "A demo runtime file changed its type or size.");
      data = await handle.readFile();
    } finally { await handle.close(); }
    requireDemo(createHash("sha256").update(data).digest("hex") === expected, `The demo file hash does not match: ${name}. Extract a fresh complete copy.`);
    total += data.length;
    requireDemo(total <= MAX_TOTAL_BYTES, "The demo runtime exceeds the supported total size.");
    files.set(name, Object.freeze({ data, contentType: MIME[extname(name).toLowerCase()] }));
  }
  return files;
}

function serverForFiles(files, entry = "got-pov.html") {
  return createServer((request, response) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("X-Frame-Options", "SAMEORIGIN");
    response.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    const host = request.headers.host;
    const port = request.socket.localPort;
    const localHost = host === `127.0.0.1:${port}` || host === `localhost:${port}`;
    const name = normalizeRequestPath(request.url, entry);
    const file = name && files.get(name);
    if (!localHost || !file) { response.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" }); response.end("Forbidden\n"); return; }
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405, { Allow: "GET, HEAD", "Content-Type": "text/plain; charset=utf-8" }); response.end("Method not allowed\n"); return;
    }
    response.writeHead(200, { "Content-Type": file.contentType, "Content-Length": file.data.length });
    response.end(request.method === "HEAD" ? undefined : file.data);
  });
}

export async function createDemoServer(directory, manifest) {
  const checked = validateDemoManifest(manifest);
  return serverForFiles(await verifyDemoFiles(directory, checked), checked.entry ?? "got-pov.html");
}

export async function startDemoServer(directory, options = {}) {
  const root = resolve(directory);
  const manifestPath = join(root, "demo-files.json");
  const info = await lstat(manifestPath);
  requireDemo(info.isFile() && !info.isSymbolicLink() && info.size <= 1024 * 1024, "The demo file manifest is missing, too large, or a symlink.");
  const manifest = validateDemoManifest(JSON.parse(await readFile(manifestPath, "utf8")));
  const files = await verifyDemoFiles(root, manifest);
  const ports = options.ports ?? Array.from({ length: 11 }, (_, index) => 5173 + index);
  requireDemo(Array.isArray(ports) && ports.length > 0 && ports.length <= 32 && ports.every(port => Number.isInteger(port) && port >= 0 && port <= 65535), "The local demo port list is invalid.");
  for (const port of ports) {
    const entry = manifest.entry ?? "got-pov.html";
    const server = serverForFiles(files, entry);
    try {
      await new Promise((resolveListen, rejectListen) => {
        const onError = error => { server.off("listening", onListening); rejectListen(error); };
        const onListening = () => { server.off("error", onError); resolveListen(); };
        server.once("error", onError); server.once("listening", onListening);
        server.listen(port, "127.0.0.1");
      });
      const address = server.address();
      requireDemo(address && typeof address === "object" && address.address === "127.0.0.1", "The demo server did not bind to loopback.");
      return {
        server, url: `http://127.0.0.1:${address.port}/${entry}`,
        close: () => new Promise((resolveClose, rejectClose) => server.close(error => error ? rejectClose(error) : resolveClose()))
      };
    } catch (error) {
      server.close();
      if (error?.code !== "EADDRINUSE") throw error;
    }
  }
  throw new Error("No local demo port is free between 5173 and 5183. Close an older demo window and try again.");
}

export function browserCommand(url, platform = process.platform) {
  let parsed;
  try { parsed = new URL(url); } catch { throw new Error("The demo browser URL is invalid."); }
  requireDemo(parsed.protocol === "http:" && parsed.hostname === "127.0.0.1" && !parsed.username && !parsed.password &&
    ENTRY_FILES.has(parsed.pathname.slice(1)) && !parsed.search && !parsed.hash && /^[0-9]+$/.test(parsed.port), "Only the local demo URL can be opened.");
  if (platform === "darwin") return { command: "open", args: [url] };
  if (platform === "linux") return { command: "xdg-open", args: [url] };
  if (platform === "win32") return { command: "rundll32.exe", args: ["url.dll,FileProtocolHandler", url] };
  return null;
}

async function main() {
  const args = process.argv.slice(2);
  requireDemo(args.every(arg => arg === "--no-open"), "Usage: node play-demo.mjs [--no-open]");
  const demo = await startDemoServer(dirname(fileURLToPath(import.meta.url)));
  console.log(`Demo ready: ${demo.url}`);
  console.log("Keep this window open. Press Ctrl+C to stop.");
  const close = () => { demo.close().then(() => process.exit(0), () => process.exit(1)); };
  process.once("SIGINT", close); process.once("SIGTERM", close);
  if (!args.includes("--no-open")) {
    const command = browserCommand(demo.url);
    if (command) {
      try {
        const child = spawn(command.command, command.args, { stdio: "ignore", detached: true, shell: false });
        child.once("error", () => console.error(`Open this URL in your browser: ${demo.url}`)); child.unref();
      } catch { console.error(`Open this URL in your browser: ${demo.url}`); }
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(`Demo could not start: ${error instanceof Error ? error.message : "Unknown startup error."}`); process.exitCode = 1; });
}
