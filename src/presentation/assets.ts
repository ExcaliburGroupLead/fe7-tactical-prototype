import type Phaser from "phaser";

const sprite = [
  "................", "......hhhh......", ".....hhhhhh.....", ".....hffffh.....",
  ".....hfdfdh.....", "......ffff......", "......ffff......", ".....ssccss.....",
  "....ssccccss....", "...fssccccssf...", "...ffccccccff...", "....cccccccc....",
  "....cccllccc....", "....llllllll....", "....cccccccc....", "....cccccccc....",
  "....cccccccc....", ".....bbbbbb.....", ".....bb..bb.....", ".....bb..bb.....",
  "....bbb..bbb....", "................"
];

// Original horse silhouette; this placeholder contains no reference-game pixels.
const horse = [
  "....................", "..............h.h...", ".............hhhh...",
  ".............hhhff..", "....hhhhhhhhhhhhh...", "..hhhhhhhhhhhhh.....",
  ".h.hhhhhhhhhhhh.....", "h..hhhhhhhhhhhh.....", "...hhhhhhhhhhh......",
  "...hh.hh..hh.hh.....", "...hh.hh..hh.hh.....", "...dd.dd..dd.dd....."
];

// Original pixel placeholders generated into bitmap textures, not extracted assets.
export function createTextures(scene: Phaser.Scene): void {
  for (const [key, base] of Object.entries({ plains: "#8ea96a", forest: "#729157", fort: "#a2a397", wall: "#696f6b" })) {
    const texture = scene.textures.createCanvas(`tile-${key}`, 32, 32)!;
    const ctx = texture.context;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 28; i++) {
      ctx.fillStyle = i % 2 ? "#ffffff0c" : "#1f37291a";
      ctx.fillRect((i * 17 + 3) % 32, (i * 11 + 5) % 32, 2, 1);
    }
    if (key === "forest") {
      for (const [x, y] of [[8, 11], [22, 15], [13, 26]]) {
        ctx.fillStyle = "#594f3e"; ctx.fillRect(x - 1, y - 2, 3, 5);
        ctx.fillStyle = "#294b38"; ctx.fillRect(x - 6, y - 9, 13, 8); ctx.fillRect(x - 3, y - 13, 7, 5);
        ctx.fillStyle = "#486e43"; ctx.fillRect(x - 4, y - 10, 8, 6); ctx.fillRect(x - 2, y - 13, 4, 4);
        ctx.fillStyle = "#719156"; ctx.fillRect(x - 2, y - 11, 3, 2);
      }
    }
    if (key === "wall" || key === "fort") {
      ctx.fillStyle = "#484f4b"; ctx.fillRect(2, 3, 28, 27);
      ctx.fillStyle = "#bec3b1"; ctx.fillRect(2, 2, 28, 4);
      for (let y = 7; y < 30; y += 7) for (let x = (y % 2) * 3; x < 30; x += 10) {
        ctx.fillStyle = "#89958b"; ctx.fillRect(x + 1, y, 8, 5);
      }
      if (key === "fort") {
        ctx.fillStyle = "#343e39"; ctx.fillRect(12, 14, 9, 18);
        ctx.fillStyle = "#d8bd70"; ctx.fillRect(24, 7, 2, 10); ctx.fillRect(26, 7, 5, 5);
      }
    }
    texture.refresh();
  }
  for (const faction of ["player", "enemy"]) {
    for (const role of ["lord", "mercenary", "cleric", "archer", "cavalier", "bandit", "armor", "boss"]) {
      const mounted = role === "cavalier";
      const texture = scene.textures.createCanvas(`${faction}-${role}`, mounted ? 28 : 24, 26)!;
      const ctx = texture.context;
      const palette: Record<string, string> = {
        h: role === "lord" ? "#b96b42" : role === "cleric" ? "#d3c6a0" : "#3d3637",
        f: "#ebc49b", d: "#343a40", s: "#d9e0dc", c: faction === "player" ? "#4278b9" : "#b24c4c",
        l: "#dbbb68", b: "#303f4a"
      };
      if (role === "cleric") palette.c = "#e8dfc1";
      if (["armor", "boss"].includes(role)) palette.h = "#bac5cb";
      if (mounted) horse.forEach((row, y) => [...row].forEach((pixel, x) => {
        if (pixel === ".") return;
        ctx.fillStyle = pixel === "h" ? "#78563d" : pixel === "f" ? "#c3a580" : "#393a35";
        ctx.fillRect(x + 3, y + 13, 1, 1);
      }));
      (mounted ? sprite.slice(0, 13) : sprite).forEach((row, y) => [...row].forEach((pixel, x) => {
        if (palette[pixel]) { ctx.fillStyle = palette[pixel]; ctx.fillRect(x + 3, y + 2, 1, 1); }
      }));
      ctx.fillStyle = "#393a35"; ctx.fillRect(20, 8, 1, 14);
      ctx.fillStyle = role === "cleric" ? "#e6c76e" : "#e2e8dc";
      if (role === "archer") { ctx.fillRect(21, 9, 1, 10); ctx.fillRect(22, 11, 1, 6); }
      else if (role === "cleric") { ctx.fillRect(18, 7, 5, 2); ctx.fillRect(20, 5, 1, 6); }
      else { ctx.fillRect(19, 4, 2, 12); ctx.fillStyle = "#dbbb68"; ctx.fillRect(17, 16, 5, 1); }
      texture.refresh();
    }
  }
}
