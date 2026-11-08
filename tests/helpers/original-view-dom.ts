/** Deliberately narrow Node adapter for originalControllerView's reduced-motion,
 * pointer/button route. No layout, HTML parsing, focus, animation, browser input,
 * or accessibility behavior is claimed. Unknown selectors fail loudly. */
export class ViewNode extends EventTarget {
  children: ViewNode[] = [];
  parent?: ViewNode;
  id = ""; className = ""; textContent = ""; innerHTML = "";
  dataset: Record<string, string> = {};
  disabled = false; open = false;
  style = { setProperty() {} };
  classList = { add: (...names: string[]) => { this.className += ` ${names.join(" ")}`; } };
  constructor(readonly tagName: string) { super(); }
  get isConnected(): boolean { return this.tagName === "body" || Boolean(this.parent?.isConnected); }
  append(...nodes: ViewNode[]) { for (const node of nodes) { node.remove(); node.parent = this; this.children.push(node); } }
  replaceChildren(...nodes: ViewNode[]) { for (const node of this.children) node.parent = undefined; this.children = []; this.append(...nodes); }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(node => node !== this); this.parent = undefined; }
  setAttribute() {}
  removeAttribute(name: string) { if (name === "data-walking") delete this.dataset.walking; }
  animate() { return { cancel() {}, onfinish: null }; }
  close() { if (this.open) { this.open = false; this.dispatchEvent(new Event("close")); } }
  showModal() { this.open = true; }
  click() { if (!this.disabled) this.dispatchEvent(new Event("click")); }
  querySelectorAll(selector: string): ViewNode[] {
    const matches = (node: ViewNode) => {
      if (selector.startsWith("#")) return node.id === selector.slice(1);
      if (selector === "[data-walking]") return node.dataset.walking !== undefined;
      if (selector === "button") return node.tagName === "button";
      throw Error(`Unimplemented test DOM selector: ${selector}`);
    };
    return this.children.flatMap(node => [...(matches(node) ? [node] : []), ...node.querySelectorAll(selector)]);
  }
  querySelector(selector: string) { return this.querySelectorAll(selector)[0] ?? null; }
  asElement() { return this as unknown as HTMLElement; }
}
export function viewDocument() {
  const document = new EventTarget();
  return Object.assign(document, { body: new ViewNode("body"), createElement: (tag: string) => new ViewNode(tag) });
}
