import Phaser from "phaser";
import type { BattleController } from "../battleController";
import { reachableTiles, attackableTilesFromReach } from "../rules/movement";
import { isOnMap, positionKey } from "../rules/stats";
import { createTextures } from "./assets";

export const TILE = 72;

export class TacticalScene extends Phaser.Scene {
  private layer?: Phaser.GameObjects.Container;
  constructor(private controller: BattleController, private ready: () => void) { super("battle"); }

  create(): void {
    createTextures(this);
    this.layer = this.add.container();
    this.redraw();
    this.ready();
  }

  redraw(): void {
    if (!this.layer) return;
    this.tweens.killAll();
    this.layer.removeAll(true);
    const { state, selectedId, mode } = this.controller;
    for (let y = 0; y < state.map.height; y++) for (let x = 0; x < state.map.width; x++) {
      const terrain = state.map.tiles[y][x].terrainId;
      this.layer.add(this.add.image(x * TILE, y * TILE, `tile-${terrain}`).setOrigin(0).setDisplaySize(TILE, TILE));
    }
    const grid = this.add.graphics();
    this.layer.add(grid);
    grid.lineStyle(1, 0x344d36, 0.19);
    for (let y = 0; y <= state.map.height; y++) grid.lineBetween(0, y * TILE, state.map.width * TILE, y * TILE);
    for (let x = 0; x <= state.map.width; x++) grid.lineBetween(x * TILE, 0, x * TILE, state.map.height * TILE);
    if (selectedId && (mode === "move" || mode === "canto")) {
      const reachable = reachableTiles(state, selectedId);
      for (const key of attackableTilesFromReach(state, selectedId)) {
        if (reachable.has(key)) continue;
        const [x, y] = key.split(",").map(Number);
        grid.fillStyle(0xc45450, 0.27).fillRect(x * TILE + 1, y * TILE + 1, TILE - 2, TILE - 2);
      }
      for (const tile of reachable.values()) grid.fillStyle(0x448acb, 0.38).fillRect(tile.position.x * TILE + 1, tile.position.y * TILE + 1, TILE - 2, TILE - 2);
    }
    if (["target", "staff", "forecast"].includes(mode)) for (const id of this.controller.targets()) {
      const { x, y } = state.units[id].position;
      grid.lineStyle(3, mode === "staff" ? 0xf9eaae : 0xffdfb0, 1).strokeRect(x * TILE + 3, y * TILE + 3, TILE - 6, TILE - 6);
    }
    if (mode === "trade-target" || mode === "rescue-target" || mode === "rescue-confirm" || mode === "take-target" || mode === "take-confirm" || (mode.startsWith("trade-") && this.controller.targetId)) {
      const ids = this.controller.targetId ? [this.controller.targetId] : this.controller.alliedTargets(mode === "rescue-target" ? "rescue" : mode === "take-target" ? "take" : "trade");
      for (const id of ids) {
        const { x, y } = state.units[id].position;
        grid.lineStyle(3, 0xf9eaae, 1).strokeRect(x * TILE + 3, y * TILE + 3, TILE - 6, TILE - 6);
      }
    }
    if (mode === "drop-target" || mode === "drop-confirm") {
      const tiles = this.controller.dropPosition ? [this.controller.dropPosition] : this.controller.dropTargets();
      for (const { x, y } of tiles) grid.lineStyle(3, 0xf9eaae, 1).strokeRect(x * TILE + 3, y * TILE + 3, TILE - 6, TILE - 6);
    }
    for (const unit of Object.values(state.units)) {
      if (!isOnMap(unit) || unit.hidden) continue;
      const cx = (unit.position.x + 0.5) * TILE;
      const cy = (unit.position.y + 0.5) * TILE;
      const color = unit.faction === "player" ? 0x326dad : 0xac3a43;
      grid.fillStyle(0x263c30, 0.22).fillEllipse(cx, cy + 17, 42, 12);
      grid.fillStyle(color, unit.hasActed ? 0.4 : 1).fillRoundedRect(cx - 17, cy + 20, 34, 7, 2);
      grid.fillStyle(0xe5eccd, 1).fillRect(cx - 14, cy + 22, 28 * unit.stats.hp / unit.stats.maxHp, 3);
      const image = this.add.image(cx, cy - 1, `${unit.faction}-${unit.classId}`).setDisplaySize(52, 57);
      if (unit.hasActed) image.setAlpha(0.52).setTint(0xbcc6c0);
      this.layer.add(image);
      if (unit.id === selectedId) {
        const ring = this.add.rectangle(cx, cy, TILE - 5, TILE - 5).setStrokeStyle(3, 0xfff0b0);
        this.layer.add(ring);
        this.tweens.add({ targets: ring, alpha: 0.45, duration: 600, yoyo: true, repeat: -1 });
      }
      if (unit.id === state.seizeUnitId || unit.id === "boss") {
        const mark = this.add.text(cx - 26, cy - 31, unit.id === "boss" ? "B" : "L", { fontFamily: "monospace", fontSize: "11px", color: "#ffffff", backgroundColor: unit.faction === "player" ? "#326dad" : "#ac3a43", padding: { x: 3, y: 1 } });
        this.layer.add(mark);
      }
      if (unit.rescuedUnitId) {
        this.layer.add(this.add.text(cx + 15, cy - 31, "R", { fontFamily: "monospace", fontSize: "11px", color: "#253c30", backgroundColor: "#fff0b0", padding: { x: 3, y: 1 } }));
      }
    }
    document.querySelector("#map-shell")?.setAttribute("data-rendered", positionKey({ x: state.map.width, y: state.map.height }));
  }
}
