const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { test } = require("node:test");
const { JSDOM } = require("jsdom");

const script = readFileSync(resolve(__dirname, "../codex-label-customizer.js"), "utf8");
const zh = "切换模式，当前模式：Codex";
const en = "Switch mode, current mode: Codex";
const zhTW = "切換模式，目前模式：Codex";
const weight = "data-codex-label-customizer-weight";
const chevron = "data-codex-label-customizer-chevron";
const wordmark = "data-codex-label-customizer-wordmark";
const display = "data-codex-label-customizer-display";
const style = 'style[data-codex-plus-ext="codex-label-customizer"]';

function button(label = zh, contents = 'Codex<svg aria-hidden="true"></svg>') {
  return `<button aria-label="${label}" aria-haspopup="menu">${contents}</button>`;
}

function fixture(t, markup = "") {
  const { window } = new JSDOM(`<body>${markup}</body>`, {
    pretendToBeVisual: true,
    runScripts: "outside-only",
    url: "app://-/index.html",
  });
  window.HTMLButtonElement.prototype.getClientRects = function () {
    return this.closest("[hidden]") ? [] : [{}];
  };
  const cleanup = [];
  window.codexPlus = { onCleanup: (callback) => cleanup.push(callback) };
  t.after(() => {
    for (const dispose of cleanup) dispose();
    window.close();
  });
  const frame = () => new Promise((done) => window.requestAnimationFrame(done));
  return {
    document: window.document,
    run: () => window.eval(script),
    cleanup,
    settle: async () => { await frame(); await frame(); },
  };
}

test("targets the original button and retains its menu action and accessible name", async (t) => {
  const page = fixture(t, `<h1>Codex</h1>${button(zh, '<span> Codex </span><svg aria-hidden="true"></svg>')}`);
  const original = page.document.querySelector("button");
  original.addEventListener("click", () => original.setAttribute("aria-expanded", "true"));
  page.run();
  await page.settle();

  assert.equal(page.document.querySelector("button"), original);
  assert.equal(original.querySelector("span").textContent, " Claude ");
  assert.ok(original.querySelector("span").hasAttribute(weight));
  assert.equal(page.document.defaultView.getComputedStyle(original.querySelector("span")).fontWeight, "600");
  assert.ok(original.querySelector("svg").hasAttribute(chevron));
  assert.equal(original.getAttribute("aria-label"), zh);
  assert.equal(page.document.querySelector("h1").textContent, "Codex");
  original.click();
  assert.equal(original.getAttribute("aria-expanded"), "true");
});

test("recognizes a button mounted after the script and a rebuilt button", async (t) => {
  const page = fixture(t);
  page.run();
  await page.settle();
  page.document.body.innerHTML = button(en);
  await page.settle();
  const oldButton = page.document.querySelector("button");
  assert.equal(oldButton.textContent, "Claude");

  oldButton.outerHTML = button(zhTW);
  await page.settle();
  assert.equal(oldButton.textContent, "Codex");
  assert.equal(page.document.querySelector("button").textContent, "Claude");
});

test("reapplies after the host writes Codex to the same text node", async (t) => {
  const page = fixture(t, button());
  page.run();
  await page.settle();
  const label = page.document.querySelector("button").firstChild;
  label.data = "Codex";
  await page.settle();
  assert.equal(label.data, "Claude");
});

test("does not overwrite a new mode or leave a stale patch if the accessible name disappears", async (t) => {
  const page = fixture(t, button());
  page.run();
  await page.settle();
  const target = page.document.querySelector("button");
  target.removeAttribute("aria-label");
  await page.settle();
  assert.equal(target.textContent, "Codex");
  assert.equal(target.hasAttribute(weight), false);

  target.setAttribute("aria-label", zh);
  await page.settle();
  assert.equal(target.textContent, "Claude");
  target.firstChild.data = "ChatGPT";
  target.setAttribute("aria-label", "切换模式，当前模式：ChatGPT");
  await page.settle();
  assert.equal(target.textContent, "ChatGPT");
  assert.equal(target.querySelector("svg").hasAttribute(chevron), false);
});

test("restores the original text when a second visible candidate appears", async (t) => {
  const page = fixture(t, button());
  page.run();
  await page.settle();
  const target = page.document.querySelector("button");
  assert.equal(target.textContent, "Claude");
  page.document.body.insertAdjacentHTML("beforeend", `<section hidden>${button(en)}</section>`);
  await page.settle();
  assert.equal(target.textContent, "Claude");
  page.document.querySelector("section").hidden = false;
  await page.settle();
  assert.deepEqual([...page.document.querySelectorAll("button")].map((node) => node.textContent), ["Codex", "Codex"]);
});

test("does not patch an ambiguous text node or hide an unrelated icon", async (t) => {
  const page = fixture(t, button(zh, '<span>Codex</span><svg aria-label="App logo"></svg>'));
  page.run();
  await page.settle();
  const target = page.document.querySelector("button");
  assert.equal(target.textContent, "Claude");
  assert.equal(target.querySelector("svg").hasAttribute(chevron), false);
  target.insertAdjacentHTML("afterbegin", "<span>Codex</span>");
  await page.settle();
  assert.equal(target.textContent, "CodexCodex");
  assert.equal(target.querySelector(`[${weight}]`), null);
});

test("hot reload is idempotent and cleanup restores the native button", async (t) => {
  const page = fixture(t, button(zh, 'Codex<svg data-icon="chevron-down"></svg><svg></svg>'));
  page.run();
  await page.settle();
  page.run();
  await page.settle();
  const target = page.document.querySelector("button");
  assert.equal(target.textContent, "Claude");
  assert.equal(page.document.querySelectorAll(style).length, 1);
  assert.equal(target.querySelectorAll(`[${chevron}]`).length, 1);
  page.cleanup[0]();
  assert.equal(target.textContent, "Claude");
  page.cleanup[1]();
  assert.equal(target.textContent, "Codex");
  assert.equal(target.querySelector(`[${chevron}]`), null);
  assert.equal(target.hasAttribute(weight), false);
  assert.equal(page.document.querySelector(style), null);
});

test("replaces the visible SVG wordmark, not the sr-only text in the current Codex markup", async (t) => {
  const markup = `<span class="button-inner">
    <span class="heading"><span class="flex">
      <span class="sr-only">Codex</span>
      <svg data-no-autosize="true" role="img" aria-hidden="true"><path></path></svg>
    </span></span>
    <svg aria-hidden="true"><path></path></svg>
  </span>`;
  const page = fixture(t, button(zh, markup));
  const [glyph, arrow] = page.document.querySelectorAll("svg");
  page.run();
  await page.settle();

  assert.equal(page.document.querySelector(".sr-only").textContent, "Codex");
  assert.equal(page.document.querySelector(".flex").getAttribute(display), "Claude");
  assert.ok(glyph.hasAttribute(wordmark));
  assert.ok(arrow.hasAttribute(chevron));
  assert.equal(glyph.hasAttribute(chevron), false);
  assert.equal(page.document.querySelector("button").getAttribute("aria-label"), zh);
  const css = page.document.querySelector(style).textContent;
  assert.match(css, /\[data-codex-label-customizer-display\]\s*\{\s*font-family: inherit !important;/);
  assert.match(css, /content:\s*attr\(data-codex-label-customizer-display\);\s*font-weight:\s*600;/);

  page.cleanup[0]();
  assert.equal(page.document.querySelector(`[${display}]`), null);
  assert.equal(glyph.hasAttribute(wordmark), false);
  assert.equal(arrow.hasAttribute(chevron), false);
});

test("leaves hidden text alone when the expected SVG wordmark is missing", async (t) => {
  const page = fixture(t, button(zh, '<span class="sr-only">Codex</span>'));
  page.run();
  await page.settle();
  assert.equal(page.document.querySelector(".sr-only").textContent, "Codex");
  assert.equal(page.document.querySelector(`[${display}]`), null);
});

test("replaces the Codex logo SVG that no longer has role=img (26.1120+)", async (t) => {
  const markup = `<span class="button-inner">
    <span class="heading"><span class="flex h-lh w-max items-center font-sans">
      <span class="sr-only">Codex</span>
      <svg aria-hidden="true" class="w-auto overflow-visible h-3.5" data-no-autosize="true" width="322" height="80" viewBox="0 0 322 80" fill="none"><path></path></svg>
    </span></span>
    <svg aria-hidden="true" class="text-tertiary"><path></path></svg>
  </span>`;
  const page = fixture(t, button(en, markup));
  const [glyph, arrow] = page.document.querySelectorAll("svg");
  page.run();
  await page.settle();

  assert.equal(page.document.querySelector(".sr-only").textContent, "Codex");
  assert.equal(page.document.querySelector(".flex").getAttribute(display), "Claude");
  assert.ok(glyph.hasAttribute(wordmark));
  assert.ok(arrow.hasAttribute(chevron));
  assert.equal(glyph.hasAttribute(chevron), false);
  assert.equal(page.document.querySelector("button").getAttribute("aria-label"), en);
});

function modeSwitch(label = zh, contents = "Codex", expanded = false) {
  return `<button id="mode-switch" aria-label="${label}" aria-haspopup="menu"
    aria-expanded="${expanded}" aria-controls="mode-options">${contents}</button>`;
}

function modeMenu(id = "mode-options", labelledBy = "mode-switch") {
  return `<div id="${id}" role="menu" aria-labelledby="${labelledBy}">
    <div role="menuitem"><span>ChatGPT</span><span>Create and explore</span></div>
    <div role="menuitem" data-state="checked"><div><div>
      <span class="menu-title" style="font-weight: 500">Codex</span>
      <span class="description">Build, debug, and ship with Codex</span>
    </div><svg aria-hidden="false" aria-label="Selected"></svg></div></div>
  </div>`;
}

test("renames only the title in the linked dropdown and leaves its typography and action alone", async (t) => {
  const page = fixture(t, `${modeSwitch(zh, "Codex", true)}${modeMenu()}${modeMenu("another-menu", "another-button")}`);
  const menu = page.document.getElementById("mode-options");
  const title = menu.querySelector(".menu-title");
  const item = title.closest('[role="menuitem"]');
  const marker = item.querySelector("svg");
  let clicks = 0;
  item.addEventListener("click", () => { clicks++; });
  page.run();
  await page.settle();

  assert.equal(title.textContent, "Claude");
  assert.equal(page.document.defaultView.getComputedStyle(title).fontWeight, "500");
  assert.equal(title.hasAttribute(weight), false);
  assert.equal(item.querySelector(".description").textContent, "Build, debug, and ship with Codex");
  assert.equal(item.getAttribute("data-state"), "checked");
  assert.equal(item.querySelector("svg"), marker);
  assert.equal(menu.querySelector('[role="menuitem"] span').textContent, "ChatGPT");
  assert.equal(page.document.querySelector("#another-menu .menu-title").textContent, "Codex");
  item.click();
  assert.equal(clicks, 1);
});

test("handles a portalled menu opened from ChatGPT and restores text on close, removal and cleanup", async (t) => {
  const page = fixture(t, modeSwitch("切换模式，当前模式：ChatGPT", "ChatGPT"));
  const trigger = page.document.getElementById("mode-switch");
  page.run();
  await page.settle();
  trigger.setAttribute("aria-expanded", "true");
  await page.settle();
  page.document.body.insertAdjacentHTML("beforeend", modeMenu());
  await page.settle();

  const menu = page.document.getElementById("mode-options");
  const title = menu.querySelector(".menu-title");
  assert.equal(trigger.textContent, "ChatGPT");
  assert.equal(title.textContent, "Claude");
  trigger.setAttribute("aria-expanded", "false");
  await page.settle();
  assert.equal(title.textContent, "Codex");

  trigger.setAttribute("aria-expanded", "true");
  await page.settle();
  assert.equal(title.textContent, "Claude");
  menu.remove();
  await page.settle();
  assert.equal(title.textContent, "Codex");
  page.document.body.append(menu);
  await page.settle();
  assert.equal(title.textContent, "Claude");
  page.cleanup[0]();
  assert.equal(title.textContent, "Codex");
});

test("ignores mismatched and ambiguous menu labels", async (t) => {
  const page = fixture(t, `${modeSwitch(en, "Codex", true)}${modeMenu("mode-options", "another-button")}`);
  const menu = page.document.getElementById("mode-options");
  page.run();
  await page.settle();
  assert.equal(menu.querySelector(".menu-title").textContent, "Codex");
  menu.setAttribute("aria-labelledby", "mode-switch");
  await page.settle();
  assert.equal(menu.querySelector(".menu-title").textContent, "Claude");
  menu.insertAdjacentHTML("beforeend", '<div role="menuitem"><span>Codex</span></div>');
  await page.settle();
  assert.equal(menu.querySelector(".menu-title").textContent, "Codex");
});
