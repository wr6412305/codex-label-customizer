# Claude 标签替换安装说明

这个文件是给 Codex++ 用户脚本使用的安装说明。它只修改 Codex++ 页面中显示的文字，不替换 ChatGPT/Codex++ 主程序。

## 需要下载的文件

下载发布页中的：

```text
codex-label-customizer.js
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
7. 回到 Codex++ 主界面，确认左侧模式按钮和下拉菜单中的 `Codex` 已显示为 `Claude`。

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

也不要修改 WindowsApps 下的官方 ChatGPT 安装文件。插件只需要替换 `Roaming\Codex++\user_scripts\` 里的同名脚本。

## 检查是否替换成功

在 PowerShell 中运行：

```powershell
Get-Content "$env:APPDATA\Codex++\user_scripts\codex-label-customizer.js" -TotalCount 8
```

输出中应该能看到：

```text
// @name         Codex Label Customizer
// @version      1.1.2
```

如果页面没有变化，请确认：

- Codex++ 正在运行，而不是只打开了官方桌面应用。
- 文件扩展名确实是 `.js`，不是 `.js.txt`。
- 文件放在 `user_scripts`，不是 Codex++ 程序安装目录。
- 在扩展页面执行了热重载，或完全重启了 Codex++。

## 卸载

删除下面的脚本文件，然后热重载扩展或重启 Codex++：

```text
%APPDATA%\Codex++\user_scripts\codex-label-customizer.js
```
