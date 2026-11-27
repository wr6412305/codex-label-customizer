// ==UserScript==
// @name         Codex Label Customizer
// @namespace    codex-label-customizer
// @version      1.0.0
// @description  Customize the visible mode-switch label in Codex++.
// @match        app://-/*
// @run-at       document-start
// ==/UserScript==

(() => {
  "use strict";

  const displayLabel = "Claude";
  const hideChevron = true;
  const runtimeKey = Symbol.for("codex-label-customizer.runtime");
  const buttonSelector = "button[aria-label]";
  const weightAttr = "data-codex-label-customizer-weight";
  const chevronAttr = "data-codex-label-customizer-chevron";
  const acceptedLabels = new Set([
    "switchmodecurrentmodecodex",
    "切换模式当前模式codex",
    "切換模式當前模式codex",
    "切換模式目前模式codex",
  ]);

  window[runtimeKey]?.dispose();

  let active = null;
  let frame = null;
  let disposed = false;

  const style = document.createElement("style");
  style.setAttribute("data-codex-plus-ext", "codex-label-customizer");
  style.textContent = `
    [${weightAttr}] { font-weight: 700 !important; }
    [${chevronAttr}] { visibility: hidden !important; }
  `;

  function isModeButton(element) {
    return element?.matches(buttonSelector) && acceptedLabels.has(
      element.getAttribute("aria-label").normalize("NFKC").toLowerCase()
        .replace(/[\s,.:;，。；：-]+/gu, ""),
    );
  }

  function isVisible(button) {
    return button.getClientRects().length > 0
      && getComputedStyle(button).visibility === "visible";
  }

  function findLabel(button) {
    const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
    let match = null;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const owned = node === active?.node && node.data === active.applied;
      if ((!owned && node.data.trim() !== "Codex") || node.parentElement.closest("svg, [hidden]")) continue;
      if (match) return null;
      match = node;
    }
    return match;
  }

  function findChevron(button) {
    const named = button.querySelectorAll(
      'svg.lucide-chevron-down, svg[data-lucide="chevron-down"], svg[data-icon="chevron-down"]',
    );
    if (named.length) return named.length === 1 ? named[0] : null;

    // Some Codex builds emit a single unlabelled SVG for the down arrow.
    const icons = button.querySelectorAll("svg");
    if (icons.length !== 1) return null;
    const icon = icons[0];
    return icon.matches("[aria-label], [aria-labelledby]") || icon.querySelector("title")
      ? null
      : icon;
  }

  function restore() {
    if (!active) return;
    const { node, original, applied, labelHost, chevron } = active;
    active = null;
    if (node.data === applied) node.data = original;
    labelHost.removeAttribute(weightAttr);
    chevron?.removeAttribute(chevronAttr);
  }

  function reconcile() {
    if (disposed || !document.head) return;
    if (!style.isConnected) document.head.append(style);

    const buttons = [...document.querySelectorAll(buttonSelector)]
      .filter((button) => isModeButton(button) && isVisible(button));
    const button = buttons.length === 1 ? buttons[0] : null;
    const node = button ? findLabel(button) : null;
    const chevron = button && hideChevron ? findChevron(button) : null;

    if (active?.button === button && node === active.node
        && active.labelHost === node.parentElement
        && node.data === active.applied
        && active.chevron === chevron) return;

    restore();
    if (!node || node.data.trim() !== "Codex") return;

    const original = node.data;
    const applied = original.replace("Codex", () => displayLabel);
    const labelHost = node.parentElement;
    active = { button, node, original, applied, labelHost, chevron };
    labelHost.setAttribute(weightAttr, "");
    chevron?.setAttribute(chevronAttr, "");
    node.data = applied;
  }

  function schedule() {
    if (disposed || frame !== null) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      reconcile();
    });
  }

  function affectsButton(node) {
    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    if (!element) return false;
    const button = element.closest(buttonSelector);
    return Boolean(active?.button.contains(element) || isModeButton(button)
      || [...element.querySelectorAll(buttonSelector)].some(isModeButton));
  }

  const observer = new MutationObserver((records) => {
    if (!style.isConnected || (active && !active.button.isConnected)
        || records.some((record) => {
          if (record.type !== "childList") return affectsButton(record.target);
          if (isModeButton(record.target.closest?.(buttonSelector))
              || active?.button.contains(record.target)) return true;
          return [...record.addedNodes, ...record.removedNodes].some(affectsButton);
        })) schedule();
  });

  function dispose() {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
    window.removeEventListener("resize", schedule);
    if (frame !== null) cancelAnimationFrame(frame);
    restore();
    style.remove();
    if (window[runtimeKey] === runtime) delete window[runtimeKey];
  }

  const runtime = { dispose };
  window[runtimeKey] = runtime;
  window.codexPlus?.onCleanup?.(dispose);
  observer.observe(document, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["aria-label", "aria-labelledby", "data-icon", "data-lucide", "class", "style", "hidden"],
  });
  window.addEventListener("resize", schedule, { passive: true });
  schedule();
})();
