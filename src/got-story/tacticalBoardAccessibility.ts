import "./tacticalBoardAccessibility.css";
/** Presentation-only board navigation. The existing click handler remains the sole action path. */
export function createTacticalBoardAccess(board: HTMLElement, insertAfter: HTMLElement) {
  const picker = document.createElement("details");
  picker.className = "tactical-tile-picker";
  const summary = document.createElement("summary");
  summary.textContent = "Choose a tile (larger controls)";
  const label = document.createElement("label");
  label.textContent = "Available tiles";
  const select = document.createElement("select");
  label.append(select);
  const activate = document.createElement("button");
  activate.type = "button";
  activate.textContent = "Select tile";
  picker.append(summary, label, activate);
  insertAfter.after(picker);
  const cells = () => Array.from(board.querySelectorAll<HTMLButtonElement>("button[data-tile]"));
  const enabled = () => cells().filter(cell => !cell.disabled);
  const setRoving = (cell?: HTMLButtonElement) => {
    for (const item of cells()) item.tabIndex = item === cell && !item.disabled ? 0 : -1;
  };
  board.addEventListener("focusin", event => {
    if (event.target instanceof HTMLButtonElement && !event.target.disabled) setRoving(event.target);
  });
  board.addEventListener("keydown", event => {
    const legal = enabled(), current = event.target;
    if (!(current instanceof HTMLButtonElement) || !legal.includes(current)) return;
    const index = legal.indexOf(current);
    const offset = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 :
      event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
    const next = event.key === "Home" ? legal[0] : event.key === "End" ? legal.at(-1) :
      offset ? legal[(index + offset + legal.length) % legal.length] : undefined;
    if (!next) return;
    event.preventDefault();
    setRoving(next);
    next.focus();
  });
  activate.addEventListener("click", () => {
    const tile = enabled().find(cell => cell.dataset.tile === select.value);
    if (!tile) return;
    tile.click();
    // If the action stayed on the board, preserve the alternate access path.
    if (!picker.hidden) select.focus();
  });
  return {
    sync() {
      const legal = enabled();
      const previous = select.value;
      const focused = legal.find(cell => cell === document.activeElement);
      const roving = legal.find(cell => cell.tabIndex === 0);
      setRoving(focused ?? roving ?? legal[0]);
      select.replaceChildren(...legal.map(cell => {
        const option = document.createElement("option");
        option.value = cell.dataset.tile!;
        option.textContent = cell.getAttribute("aria-label") ?? option.value;
        return option;
      }));
      if (legal.some(cell => cell.dataset.tile === previous)) select.value = previous;
      picker.hidden = legal.length === 0;
      activate.disabled = legal.length === 0;
    }
  };
}

