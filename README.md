# Codex Label Customizer

A single-file [Codex++](https://github.com/BigPizzaV3/CodexPlusPlus) user script that shows **Claude** instead of **Codex** on the sidebar mode switch and its menu item. The button's down arrow is hidden by default.

It changes the displayed text inside the original button, including in builds that draw the Codex wordmark as an SVG. Inside the linked dropdown it renames only the Codex item title, leaving its description, selection indicator and action intact. The active mode, model and button's accessibility label do not change.

## Install

1. Install and run Codex++ first. The official desktop app alone does not load this script.
2. Download [codex-label-customizer.js](https://raw.githubusercontent.com/wr6412305/codex-label-customizer/main/codex-label-customizer.js) and place it in the Codex++ user scripts directory:
   - Windows: `%APPDATA%\Codex++\user_scripts\`
   - macOS: `~/.config/Codex++/user_scripts/`
3. Reload user scripts in Codex++, or restart the app through Codex++.

To change the visible label, edit `displayLabel` near the top of the file. Set `hideChevron` to `false` to keep the arrow. Remove the file and reload or restart to uninstall.

## Scope

- Targets the sidebar button by its accessible mode-switch label in English, Simplified Chinese or Traditional Chinese. If no single visible match is found, it leaves the page unchanged.
- Does not read chats, call host APIs for data, use the network or modify the Codex installation. Node.js and npm are only needed to run the tests.
- Unofficial project, inspired by the DOM lifecycle approach in [TokenLens for Codex](https://github.com/LingYingNX/TokenLens-for-Codex).

## Test

```sh
npm ci
npm run check
npm test
```

The tests exercise matching, redraws, duplicate loading, ambiguous targets and cleanup against DOM fixtures. A new Codex build can change the button markup or wording.

## License

[MIT](LICENSE)
