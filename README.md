# Codex Label Customizer

A single-file [Codex++](https://github.com/BigPizzaV3/CodexPlusPlus) user script that shows **Claude** instead of **Codex** on the sidebar mode switch and its menu item. The button's down arrow is hidden by default.

It changes the displayed text inside the original button, including in builds that draw the Codex wordmark as an SVG. Inside the linked dropdown it renames only the Codex item title, leaving its description, selection indicator and action intact. The active mode, model and button's accessibility label do not change.

The user script cannot change the Windows taskbar title. On Windows, the official app locks the native window title, so the taskbar stays on the host name even if the page title changes. An optional PowerShell helper in [`windows/chatgpt-taskbar-claude`](windows/chatgpt-taskbar-claude) can set the official ChatGPT.exe taskbar title to **Claude** from outside the app. It does not retitle the Codex++ window.

## Install on Windows

The exact file to replace is:

```text
%APPDATA%\Codex++\user_scripts\codex-label-customizer.js
```

On a normal Windows installation, `%APPDATA%` expands to a path like:

```text
C:\Users\<你的用户名>\AppData\Roaming
```

Therefore the complete directory is usually:

```text
C:\Users\<你的用户名>\AppData\Roaming\Codex++\user_scripts\
```

1. Install and run Codex++ first. The official desktop app alone does not load this script.
2. Download [codex-label-customizer.js](https://raw.githubusercontent.com/wr6412305/codex-label-customizer/main/codex-label-customizer.js).
3. Press `Win+R`, enter `%APPDATA%\Codex++\user_scripts`, and press Enter.
4. If `codex-label-customizer.js` already exists, rename it to `codex-label-customizer.js.bak` as a backup.
5. Copy the downloaded file into this directory. When Windows asks whether to replace the existing file, choose **Replace**.
6. In Codex++, open **扩展** and choose **热重载拓展**. If that command is unavailable, completely close and restart Codex++.

Do **not** copy the script into the Codex++ program directory, such as:

```text
C:\Users\<你的用户名>\AppData\Local\Programs\Codex++\
```

Do **not** replace `codex-plus-plus.exe`, `user_scripts.json`, or files under the official ChatGPT installation directory. Only the file under `user_scripts` should be replaced.

For a Chinese step-by-step version, see [INSTALL.zh-CN.md](INSTALL.zh-CN.md).

### Windows taskbar title

The user script does not change the taskbar. To keep the official ChatGPT.exe window title at Claude, use the helper in [`windows/chatgpt-taskbar-claude`](windows/chatgpt-taskbar-claude). Download the helper from the release, or use that folder after cloning the repository. Run the commands from the helper folder. Do not put these scripts in the Codex++ `user_scripts` directory or the official app directory.

Start (current user session only; it does not start at logon, so run this again after a reboot):

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Start-ChatGPTTitle.ps1"
```

Stop:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Stop-ChatGPTTitle.ps1"
```

The helper checks about twice a second and sets the official visible `Chrome_WidgetWin_1` title to Claude when it is not already Claude. The Codex++ window is left unchanged. Stopping the helper may let the official app change the title back to ChatGPT. See [windows/chatgpt-taskbar-claude/使用说明.txt](windows/chatgpt-taskbar-claude/使用说明.txt) for details.

### macOS

The user scripts directory is:

```text
~/.config/Codex++/user_scripts/
```

Copy the script there, reload user scripts in Codex++, or restart the app.

To change the visible label, edit `displayLabel` near the top of the file. Set `hideChevron` to `false` to keep the arrow. Remove the file from the `user_scripts` directory and reload or restart to uninstall.

The Windows taskbar helper is not used on macOS.

## Scope

- Targets the sidebar button by its accessible mode-switch label in English, Simplified Chinese or Traditional Chinese. If no single visible match is found, it leaves the page unchanged.
- Does not read chats, call host APIs for data, use the network or modify the Codex installation. Node.js and npm are only needed to run the tests.
- Does not change the Windows taskbar or the official ChatGPT.exe window title. That optional behavior is provided by the separate PowerShell helper above.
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
