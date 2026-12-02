// ==UserScript==
// @name         Codex Label Customizer
// @namespace    codex-label-customizer
// @version      1.1.2
// @description  Customize the visible mode-switch and menu labels in Codex++.
// @match        app://-/*
// @run-at       document-start
// ==/UserScript==

(() => {
  "use strict";

  const displayLabel = "Claude";
  const hideChevron = true;
  const labelWeight = 600;
  const runtimeKey = Symbol.for("codex-label-customizer.runtime");
  const buttonSelector = "button[aria-label]";
  const menuSelector = '[role="menu"]';
  const menuItemSelector = '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]';
  const weightAttr = "data-codex-label-customizer-weight";
  const chevronAttr = "data-codex-label-customizer-chevron";
  const wordmarkAttr = "data-codex-label-customizer-wordmark";
  const displayAttr = "data-codex-label-customizer-display";
  const modeLabels = new Map([
    "switchmodecurrentmode",
    "切换模式当前模式",
    "切換模式當前模式",
    "切換模式目前模式",
  ].flatMap((prefix) => ["codex", "chatgpt"].map((mode) => [prefix + mode, mode])));

  window[runtimeKey]?.dispose();

  let active = null;
  let activeMenu = null;
  let modeButton = null;
  let frame = null;
  let disposed = false;

  const style = document.createElement("style");
  style.setAttribute("data-codex-plus-ext", "codex-label-customizer");
  style.textContent = `
    [${weightAttr}] { font-weight: ${labelWeight} !important; }
    [${chevronAttr}] { visibility: hidden !important; }
    [${wordmarkAttr}] { display: none !important; }
    [${displayAttr}] { font-family: inherit !important; }
    [${displayAttr}]::after {
      content: attr(${displayAttr});
      font-weight: ${labelWeight};
      white-space: nowrap;
    }
  `;

  function modeFor(element) {
    if (!element?.matches(buttonSelector)) return null;
    return modeLabels.get(
      element.getAttribute("aria-label").normalize("NFKC").toLowerCase()
        .replace(/[\s,.:;，。；：-]+/gu, ""),
    );
  }

  function isModeButton(element) {
    return Boolean(modeFor(element));
  }

  function isVisible(button) {
    return button.getClientRects().length > 0
      && getComputedStyle(button).visibility === "visible";
  }

  function findLabel(container, patch, accept = () => true) {
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    let match = null;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const owned = node === patch?.node && node.data === patch.applied;
      if ((!owned && node.data.trim() !== "Codex")
          || node.parentElement.closest("svg, [hidden]") || !accept(node.parentElement)) continue;
      if (match) return null;
      match = node;
    }
    return match;
  }

  function findWordmark(labelHost) {
    const sibling = labelHost.nextElementSibling;
    // Current Codex builds (26.1120+) draw the Codex logo as an SVG without role="img".
    // Older builds used a lettermark SVG that did include role="img".
    return labelHost.matches(".sr-only")
      && sibling?.matches('svg[aria-hidden="true"][data-no-autosize="true"]')
      ? sibling
      : null;
  }

  function findChevron(button, wordmark) {
    const named = [...button.querySelectorAll(
      'svg.lucide-chevron-down, svg[data-lucide="chevron-down"], svg[data-icon="chevron-down"]',
    )].filter((icon) => icon !== wordmark);
    if (named.length) return named.length === 1 ? named[0] : null;

    // Some Codex builds emit a single unlabelled SVG for the down arrow.
    const icons = [...button.querySelectorAll("svg")].filter((icon) => icon !== wordmark);
    if (icons.length !== 1) return null;
    const icon = icons[0];
    return icon.matches("[aria-label], [aria-labelledby]") || icon.querySelector("title")
      ? null
      : icon;
  }

  function restore() {
    if (!active) return;
    const { node, original, applied, labelHost, chevron, wordmark, displayHost } = active;
    active = null;
    if (!wordmark && node.data === applied) node.data = original;
    labelHost.removeAttribute(weightAttr);
    chevron?.removeAttribute(chevronAttr);
    wordmark?.removeAttribute(wordmarkAttr);
    displayHost?.removeAttribute(displayAttr);
  }

  function reconcileButton(button) {
    const node = button ? findLabel(button, active) : null;
    const labelHost = node?.parentElement;
    const wordmark = labelHost ? findWordmark(labelHost) : null;
    const displayHost = wordmark?.parentElement;
    const chevron = button && hideChevron ? findChevron(button, wordmark) : null;

    if (active?.button === button && node === active.node
        && active.labelHost === labelHost
        && node.data === active.applied
        && active.wordmark === wordmark
        && active.displayHost === displayHost
        && active.chevron === chevron) return;

    restore();
    if (!node || node.data.trim() !== "Codex") return;
    if (labelHost.matches(".sr-only") && !wordmark) return;

    const original = node.data;
    const applied = wordmark ? original : original.replace("Codex", () => displayLabel);
    active = { button, node, original, applied, labelHost, chevron, wordmark, displayHost };
    chevron?.setAttribute(chevronAttr, "");
    if (wordmark) {
      // Leave the host's SVG and accessibility text in place for React and cleanup.
      wordmark.setAttribute(wordmarkAttr, "");
      displayHost.setAttribute(displayAttr, displayLabel);
    } else {
      labelHost.setAttribute(weightAttr, "");
      node.data = applied;
    }
  }

  function openMenu(button) {
    if (!button?.isConnected || button.getAttribute("aria-haspopup") !== "menu"
        || button.getAttribute("aria-expanded") !== "true") return null;
    const controls = button.getAttribute("aria-controls");
    const menu = controls && document.getElementById(controls);
    if (!menu?.matches?.(menuSelector) || menu.hidden || menu.getAttribute("aria-hidden") === "true") return null;
    const labelledBy = menu.getAttribute("aria-labelledby");
    return !labelledBy || labelledBy.split(/\s+/).includes(button.id) ? menu : null;
  }

  function restoreMenu() {
    if (!activeMenu) return;
    const { node, original, applied } = activeMenu;
    activeMenu = null;
    if (node.data === applied) node.data = original;
  }

  function reconcileMenu(menu) {
    const node = menu && findLabel(menu, activeMenu, (element) => {
      if (element.closest('.sr-only, [aria-hidden="true"]')) return false;
      return element.closest(menuItemSelector)?.closest(menuSelector) === menu;
    });
    if (activeMenu?.menu === menu && activeMenu.node === node && node.data === activeMenu.applied) return;

    restoreMenu();
    if (!node || node.data.trim() !== "Codex") return;
    const original = node.data;
    const applied = original.replace("Codex", () => displayLabel);
    activeMenu = { menu, node, original, applied };
    node.data = applied;
  }

  function reconcile() {
    if (disposed || !document.head) return;
    if (!style.isConnected) document.head.append(style);

    const buttons = [...document.querySelectorAll(buttonSelector)]
      .filter((button) => isModeButton(button) && isVisible(button));
    modeButton = buttons.length === 1 ? buttons[0] : null;
    reconcileButton(modeFor(modeButton) === "codex" ? modeButton : null);
    reconcileMenu(openMenu(modeButton));
  }

  function schedule() {
    if (disposed || frame !== null) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      reconcile();
    });
  }

  function affectsTarget(node, menu) {
    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    if (!element) return false;
    const button = element.closest(buttonSelector);
    return Boolean(modeButton?.contains(element) || isModeButton(button)
      || (menu && (menu.contains(element) || element.contains(menu)))
      || activeMenu?.menu.contains(element)
      || [...element.querySelectorAll(buttonSelector)].some(isModeButton));
  }

  const observer = new MutationObserver((records) => {
    const menu = openMenu(modeButton);
    if (!style.isConnected || (modeButton && !modeButton.isConnected)
        || (activeMenu && activeMenu.menu !== menu)
        || records.some((record) => {
          if (record.type !== "childList") return affectsTarget(record.target, menu);
          if (isModeButton(record.target.closest?.(buttonSelector))
              || modeButton?.contains(record.target) || menu?.contains(record.target)) return true;
          return [...record.addedNodes, ...record.removedNodes].some((node) => affectsTarget(node, menu));
        })) schedule();
  });

  function dispose() {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
    window.removeEventListener("resize", schedule);
    if (frame !== null) cancelAnimationFrame(frame);
    restore();
    restoreMenu();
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
    attributeFilter: [
      "aria-label", "aria-labelledby", "aria-hidden", "aria-controls", "aria-expanded", "aria-haspopup",
      "id", "role", "data-no-autosize",
      "data-icon", "data-lucide", "class", "style", "hidden",
    ],
  });
  window.addEventListener("resize", schedule, { passive: true });
  schedule();
})();
