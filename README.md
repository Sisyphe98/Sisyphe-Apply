# Sisyphe Apply

> 本地优先、开源可下载的 AI 求职投递助手。
> 上传简历 + 粘贴 JD → 自动生成中文 Cover Letter → **存入你的邮箱草稿箱（不自动发送）**。

![Sisyphe Apply 界面](docs/preview.png)

## 为什么做这个

投实习时，JD 大量来自微信群 / 小红书，需要邮件投递。每投一封要反复：填收信人、写标题、传 PDF 简历、写 Cover Letter、粘正文、检查发送——单封 15–20 分钟，且容易发错。

Sisyphe Apply 把固定流程自动化，但**保留最后一道人工闸门**：只生成草稿，绝不替你发送。

## 核心特性

- ✅ 上传 PDF 简历，自动解析姓名 / 学校 / 专业 / 技能 / 实习 / 项目经历
- ✅ 粘贴 JD，自动提取岗位、公司、收信邮箱、邮件标题格式、简历命名格式
- ✅ **AI 生成 Cover Letter**：默认走无需 Key 的公共 AI 接口（快、质量好）；也可回退本地 Ollama（隐私优先，较慢）
- ✅ 按 JD 的「邮件主题 / 简历命名」格式，自动带入毕业年份、出勤天数、实习时长、入职时间
- ✅ 通过 IMAP 把含 PDF 附件的邮件**存入草稿箱**（QQ / 163 / 126）
- ✅ 本地优先：简历、授权码只留在你本机

## AI 生成说明（无需任何 API Key）

生成 Cover Letter 时按以下顺序尝试：

1. **公共 AI 接口（默认）**：`text.pollinations.ai`，无需 Key，约 7–15 秒，质量好。
   - ⚠️ 该模式下简历和 JD 会发送到公共接口。
2. **本地 Ollama**：若公共接口不可用，自动回退到本机模型（不联网，CPU 上约 1–2 分钟）。
   - 安装 Ollama 并执行 `ollama pull qwen2.5:3b` 即可启用。
3. **内置规则模板**：以上都不可用时回退，保证功能不中断。

> 想只用本地模型、不上传云端：启动前设置环境变量 `AI_PROVIDER=ollama`。

## 工作原理

1. 从简历文本中自动提取你的邮箱（需为 QQ/163/126），并按域名判断服务商
2. 按段落解析简历中的姓名、学校、专业、技能、实习 / 项目经历
3. 解析 JD 中的岗位、公司、收信邮箱、邮件标题格式、简历命名格式
4. 用 AI（公共接口 / 本地 Ollama）或内置模板生成中文 Cover Letter
5. 按 JD 要求生成邮件标题，并重命名 PDF 简历附件
6. 把「标题 + 正文 + PDF 简历附件」通过 IMAP 写入草稿箱

## 隐私说明

- 简历、授权码只保存在**本机**；授权码存在 `data/config.json`（已 gitignore），只在连接 IMAP 时使用，不会回传浏览器或发送给 AI
- 默认公共 AI 模式下，简历 / JD 会发送到 Pollinations 公共接口；介意请设置 `AI_PROVIDER=ollama` 使用本地模型
- 只写草稿，**永不自动发送**

## 快速开始

### Windows 安装包（推荐给普通用户）

下载 [Sisyphe-Apply-Windows-Setup-0.1.0.zip](https://github.com/Sisyphe98/Sisyphe-Apply/releases/download/v0.1.0/Sisyphe-Apply-Windows-Setup-0.1.0.zip)，解压后双击 `install.bat`。

会自动：
- 安装到 `%LOCALAPPDATA%\Sisyphe Apply`
- 创建桌面 / 开始菜单快捷方式
- 设置登录自启（后台隐藏运行，无控制台）
- Node 崩溃后看门狗 3 秒自动重启
- 注册卸载入口（安装目录 `uninstall.bat`，或 Windows 设置 → 应用）

> 如果系统不允许注册任务计划，会自动回退到「启动」文件夹自启，同样不需要管理员权限。

### 方式零：Windows / macOS 便携版（免安装 Node.js）

**Windows**  
下载 [Sisyphe-Apply-portable-win64.zip](https://github.com/Sisyphe98/Sisyphe-Apply/releases/download/v0.1.0/Sisyphe-Apply-portable-win64.zip)，解压后双击 `Sisyphe-Apply.exe`。浏览器会自动打开 http://localhost:3000；关闭命令行窗口即可停止。

**macOS（Apple Silicon / M1–M4）**  
下载 [Sisyphe-Apply-macOS-arm64.zip](https://github.com/Sisyphe98/Sisyphe-Apply/releases/download/v0.1.0/Sisyphe-Apply-macOS-arm64.zip)，解压后双击 `start.command`。浏览器会自动打开 http://localhost:3000；关闭终端窗口即可停止。

**macOS（Intel）**  
下载 [Sisyphe-Apply-macOS-x64.zip](https://github.com/Sisyphe98/Sisyphe-Apply/releases/download/v0.1.0/Sisyphe-Apply-macOS-x64.zip)，解压后双击 `start.command`。

> macOS 首次运行若提示“无法验证开发者”：右键 `start.command` → 打开 → 打开；或在终端运行 `chmod +x node start.command && ./start.command`；仍被拦截时到「系统设置 → 隐私与安全性 → 仍要打开」，或运行 `xattr -dr com.apple.quarantine "Sisyphe Apply"`。

> 若提示“没有正确的访问权限”：在终端运行 `bash start.command`，或 `chmod +x node start.command && ./start.command`。

> Windows 首次运行若提示“Windows 已保护你的电脑”，点“更多信息”→“仍要运行”（exe 未做代码签名，属正常提示）。

### 创建桌面快捷方式（Windows）

双击 `scripts\create-desktop-shortcut.bat`，会在桌面创建 `Sisyphe Apply` 快捷方式，图标使用 `assets\Sisyphe-Apply.ico`。

快捷方式指向 `open-app.bat`：服务没起时自动拉起，等端口就绪再打开浏览器。

> 如果桌面图标没刷新，注销重登一次；Windows 图标缓存较顽固。

> 想重新生成图标：`python scripts/build-app-icon.py`（需 Pillow + numpy）。

### Windows 稳定启动（登录自启，可选）

无需管理员权限：

- `scripts\install-autostart.ps1`：优先注册任务计划（崩溃自动重启）；无权限时自动回退到「启动」文件夹，登录后隐藏启动服务。
- `open-app.bat`：桌面快捷方式入口；服务没起时自动拉起，等端口就绪再开浏览器。
- `stop-app.bat`：停止后台服务。
- `scripts\uninstall-autostart.ps1`：移除自启。

服务在后台运行，无控制台窗口；日志在 `data\server.log`。Node 崩溃后 `run-server.bat` 会在 3 秒后自动重启（最多 30 次）。

### 方式一：Windows 一键启动

1. 安装 [Node.js](https://nodejs.org/)（≥ 20）
2. 双击 `start.bat`
3. 浏览器打开 http://localhost:3000

### 方式二：手动启动

```bash
npm install
npm run build
npm start
# 打开 http://localhost:3000
```

### 开发模式

```bash
npm install
npm run dev
# 前端 http://localhost:5173，后端 http://localhost:3000
```

## 使用

1. 打开 http://localhost:3000
2. 上传**文字版** PDF 简历（**简历中需包含你的 QQ/163/126 邮箱**），填写该邮箱的授权码 → 下一步
3. 填写**毕业年份、每周可出勤天数、预计实习时长、最早入职时间** → 下一步
4. 粘贴岗位 JD（**JD 中需包含投递邮箱**）→ 下一步
5. 去你的邮箱「草稿箱」检查内容，确认无误后由你自己点击发送

> 💡 **记住设置**：首次填完简历、授权码和补充信息并点「下一步」后，应用会把它们保存在本机 `data/config.json`。之后重新打开 http://localhost:3000 会**直接进入 JD 页**，不用重复填写。想重新填写，删除 `data/config.json` 即可。

> ⚠️ 授权码不是登录密码！请先在邮箱设置里开启 IMAP/SMTP 服务后获取「授权码 / 客户端授权密码」。
> - QQ 邮箱：设置 → 账户 → 开启 IMAP/SMTP → 短信验证后获得授权码
> - 163/126：设置 → POP3/SMTP/IMAP → 开启 IMAP/SMTP → 扫码/验证后获得客户端授权密码

## 技术栈

- 前端：React 18 + Vite + TypeScript + Tailwind CSS
- 后端：Node.js + Express
- PDF 解析：pdf-parse
- AI：Pollinations 公共接口（默认，无需 Key）/ Ollama 本地模型（可选）
- 回退生成器：内置规则模板
- 邮件：nodemailer（组装 MIME）+ imapflow（IMAP 存草稿）

## 路线图

- [x] MVP：单次投递、AI 生成、存草稿
- [ ] 批量处理多个 JD
- [ ] 投递记录管理 / 跟进提醒
- [ ] 打包为可执行文件
- [ ] 托管 SaaS 版本

## License

MIT
