// A bounded, deterministic ZIP_STORED writer for the allowlisted game files.
// No compression, ZIP64, encryption, external process or runtime dependency.
const table = Uint32Array.from({ length: 256 }, (_, value) => {
  let crc = value;
  for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  return crc >>> 0;
});

export function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = table[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export function createStoredZip(files) {
  if (!(files instanceof Map) || files.size < 1 || files.size > 512) throw new Error("Invalid release ZIP file list.");
  const local = [], central = []; let offset = 0;
  for (const [name, bytes] of [...files].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
    if (typeof name !== "string" || !/^[A-Za-z0-9_][A-Za-z0-9_./-]*$/.test(name) || name.length > 240 ||
        name.split("/").some(part => !part || part === "." || part === "..") || !Buffer.isBuffer(bytes) || bytes.length > 32 * 1024 * 1024)
      throw new Error("Invalid release ZIP member.");
    if (offset + bytes.length > 128 * 1024 * 1024) throw new Error("Release ZIP is too large.");
    const filename = Buffer.from(name, "ascii"), crc = crc32(bytes);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0); header.writeUInt16LE(20, 4);
    header.writeUInt16LE(33, 12); // 1980-01-01, midnight.
    header.writeUInt32LE(crc, 14); header.writeUInt32LE(bytes.length, 18); header.writeUInt32LE(bytes.length, 22);
    header.writeUInt16LE(filename.length, 26);
    local.push(header, filename, bytes);
    const directory = Buffer.alloc(46);
    directory.writeUInt32LE(0x02014b50, 0); directory.writeUInt16LE((3 << 8) | 20, 4); directory.writeUInt16LE(20, 6);
    directory.writeUInt16LE(33, 14); directory.writeUInt32LE(crc, 16);
    directory.writeUInt32LE(bytes.length, 20); directory.writeUInt32LE(bytes.length, 24); directory.writeUInt16LE(filename.length, 28);
    directory.writeUInt32LE(((0o100000 | (name === "Start-Demo.command" ? 0o755 : 0o644)) << 16) >>> 0, 38);
    directory.writeUInt32LE(offset, 42);
    central.push(directory, filename); offset += header.length + filename.length + bytes.length;
  }
  const size = central.reduce((total, value) => total + value.length, 0), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.size, 8); end.writeUInt16LE(files.size, 10);
  end.writeUInt32LE(size, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, ...central, end]);
}
