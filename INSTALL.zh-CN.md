# Claude 标签替换安装说明

这个文件是给 Codex++ 用户脚本使用的安装说明。用户脚本只修改 Codex++ 页面中显示的文字，不替换 ChatGPT/Codex++ 主程序，也改不了 Windows 任务栏标题。

官方应用会拦截页面改标题，并把系统窗口标题锁在 `ChatGPT`。如果需要让官方 ChatGPT.exe 窗口的任务栏一直显示 `Claude`，请另外使用发布包中的 Windows PowerShell 助手，不要把它放到用户脚本目录。该助手不会改 Codex++ 窗口的标题。

## 需要下载的文件

下载发布页中的：

```text
codex-label-customizer.js
```

如果还需要改 Windows 任务栏标题，再下载同页中的：

```text
chatgpt-taskbar-claude.zip
```

发布页：

<https://github.com/wr6412305/codex-label-customizer/releases>

## Windows 正确目录

脚本必须放在 Codex++ 的用户脚本目录：

```text
%APPDATA%\Codex++\user_scripts\
```

在本机通常对应：

```text
C:\Users\你的用户名\AppData\Roaming\Codex++\user_scripts\
```

最简单的打开方法：

1. 按 `Win+R`。
2. 输入 `%APPDATA%\Codex++\user_scripts`。
3. 按回车。

打开后，应当看到或创建这个文件：

```text
C:\Users\你的用户名\AppData\Roaming\Codex++\user_scripts\codex-label-customizer.js
```

## 替换步骤

1. 先退出正在运行的脚本编辑器或下载窗口，确保下载完成。
2. 在 `user_scripts` 目录中找到旧的 `codex-label-customizer.js`。
3. 建议先把旧文件改名为：

   ```text
   codex-label-customizer.js.bak
   ```

4. 把新下载的 `codex-label-customizer.js` 复制到同一个 `user_scripts` 目录。
5. 如果 Windows 提示文件已存在，选择 **替换目标中的文件**。
6. 打开 Codex++，进入 **扩展** 页面，点击 **热重载拓展**。
7. 回到 Codex++ 主界面，确认左侧模式按钮和下拉菜单中的 `Codex` 已显示为 `Claude`。任务栏不会因为替换这个脚本而改变。

如果找不到“热重载拓展”，完全退出 Codex++ 后重新启动。

## 不要放错目录

下面这个是 Codex++ 程序安装目录，不是用户脚本目录：

```text
C:\Users\你的用户名\AppData\Local\Programs\Codex++\
```

不要把 `codex-label-customizer.js` 放到这个目录，也不要替换以下文件：

```text
codex-plus-plus.exe
user_scripts.json
```

也不要修改 WindowsApps 下的官方 ChatGPT 安装文件。插件只需要替换 `Roaming\Codex++\user_scripts\` 里的同名脚本。任务栏助手也不要放到这个目录，或放到 `user_scripts`。

## 检查是否替换成功

在 PowerShell 中运行：

```powershell
Get-Content "$env:APPDATA\Codex++\user_scripts\codex-label-customizer.js" -TotalCount 8
```

输出中应该能看到：

```text
// @name         Codex Label Customizer
// @version      1.2.0
```

如果页面没有变化，请确认：

- Codex++ 正在运行，而不是只打开了官方桌面应用。
- 文件扩展名确实是 `.js`，不是 `.js.txt`。
- 文件放在 `user_scripts`，不是 Codex++ 程序安装目录。
- 在扩展页面执行了热重载，或完全重启了 Codex++。

## Windows 任务栏标题（可选）

用户脚本改不了任务栏。把 `chatgpt-taskbar-claude.zip` 解压到任意可写目录（不要解压到官方安装目录或 `user_scripts`），在解压后的目录中运行：

启动（只对当前登录会话有效，不会开机自启；重启电脑后需要再运行一次）：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Start-ChatGPTTitle.ps1"
```

停止：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File ".\Stop-ChatGPTTitle.ps1"
```

助手会把官方 ChatGPT.exe 可见窗口的任务栏标题一直保持为 `Claude`，不会改 Codex++ 窗口。更完整的说明见解压目录中的 `使用说明.txt`。停止助手后，官方应用可能会把标题改回 `ChatGPT`。

## 卸载

删除下面的脚本文件，然后热重载扩展或重启 Codex++：

```text
%APPDATA%\Codex++\user_scripts\codex-label-customizer.js
```

如果启动过任务栏助手，先运行 `Stop-ChatGPTTitle.ps1`，再删除助手所在目录。
