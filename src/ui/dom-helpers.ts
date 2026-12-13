export function uiDoc(node?: Node | null): Document {
  if (node?.ownerDocument) return node.ownerDocument;
  if (typeof activeDocument !== 'undefined') return activeDocument;
  if (typeof activeWindow !== 'undefined') return activeWindow.document;
  return window.document;
}

export function uiEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
  doc?: Document,
): HTMLElementTagNameMap[K] {
  if (!doc && typeof createEl === 'function') {
    const info: DomElementInfo = {};
    if (className) info.cls = className;
    if (text !== undefined) info.text = text;
    return createEl(tag, info);
  }
  const targetDoc = doc ?? uiDoc();
  const node = targetDoc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function uiFragment(doc?: Document): DocumentFragment {
  if (!doc && typeof createFragment === 'function') {
    return createFragment();
  }
  return (doc ?? uiDoc()).createDocumentFragment();
}
