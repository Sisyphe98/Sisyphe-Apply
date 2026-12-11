# Sisyphe Apply 海投邮件助手

> 面向邮箱渠道海投场景的投递提效工具。  
> 粘贴 JD，即可在邮箱草稿箱生成一封符合 JD 要求的完整邮件——收件人、主题、简历命名、附件和 Cover Letter 一次到位。

![Sisyphe Apply 界面](docs/preview.png)

## 为什么做这个

同类工具和通用大模型通常只解决 **Cover Letter 内容**。你拿到一段文本后，仍然要自己按 JD 要求：

- 填收件人 / 抄送
- 写邮件主题
- 重命名简历 PDF
- 添加附件
- 粘正文、检查发送

Sisyphe Apply 把这些中间动作收进产品：**粘贴 JD → 邮箱草稿箱出现完整邮件**。

已用 10+ 次真实投递验证，草稿可直接在 QQ/163 邮箱确认发送。

> 产品边界：一次一封、只存草稿、不自动发送。效率来自把流程内化，不是替你群发。

## 核心能力

- **简历解析**：上传文字版 PDF，自动提取姓名、学校、专业、邮箱、实习 / 项目 / 技能。
- **JD 解析**：提取岗位、公司、收件人、抄送、邮件主题格式、简历命名格式。
- **Cover Letter**：中文、450–600 字，围绕 2–3 个核心 JD 要求，匹配 2 段经历。
- **命名规则**：按 JD 自动生成邮件主题与简历附件名；支持届 / 级、天 / 月归一化。
- **直接写草稿**：通过 IMAP 把「主题 + 正文 + PDF 附件」写入 QQ / 163 / 126 草稿箱。
- **记住设置**：填过一次后，再次打开直接进入 JD 页，不用重复上传。
- **本地优先**：简历、授权码只留在本机；AI 发送前脱敏，可选本地 Ollama。
- **稳定启动**：Windows 安装包支持桌面快捷方式、登录自启、崩溃自动重启、卸载入口。

## 下载与安装

| 平台 | 下载文件 | 使用方式 |
|---|---|---|
| **Windows（推荐）** | [Sisyphe-Apply-Windows-Setup-0.1.0.zip](https://github.com/Sisyphe98/Sisyphe-Apply/releases/download/v0.1.0/Sisyphe-Apply-Windows-Setup-0.1.0.zip) | 解压后双击 `install.bat` |
| Windows 便携版 | [Sisyphe-Apply-portable-win64.zip](https://github.com/Sisyphe98/Sisyphe-Apply/releases/download/v0.1.0/Sisyphe-Apply-portable-win64.zip) | 解压后双击 `Sisyphe-Apply.exe` |
| macOS Apple Silicon | [Sisyphe-Apply-macOS-arm64.zip](https://github.com/Sisyphe98/Sisyphe-Apply/releases/download/v0.1.0/Sisyphe-Apply-macOS-arm64.zip) | 解压后双击 `start.command` |
| macOS Intel | [Sisyphe-Apply-macOS-x64.zip](https://github.com/Sisyphe98/Sisyphe-Apply/releases/download/v0.1.0/Sisyphe-Apply-macOS-x64.zip) | 解压后双击 `start.command` |
| 源码 | `git clone` | 见下方「从源码运行」 |

完整发布页：[Releases v0.1.0](https://github.com/Sisyphe98/Sisyphe-Apply/releases/tag/v0.1.0)

### Windows 安装包（推荐）

解压后双击 `install.bat`，会自动：

- 安装到 `%LOCALAPPDATA%\Sisyphe Apply`
- 创建桌面 / 开始菜单快捷方式
- 设置登录自启（后台隐藏运行，无控制台）
- Node 崩溃后 3 秒自动重启（看门狗）
- 注册卸载入口：安装目录 `uninstall.bat`，或 Windows 设置 → 应用

不需要管理员权限。如果系统不允许注册任务计划，会自动回退到「启动」文件夹自启。

### Windows 便携版

解压后双击 `Sisyphe-Apply.exe`。浏览器自动打开 http://localhost:3000；关闭命令行窗口即停止。  
适合不想安装、只想临时使用的场景。

### macOS

- Apple Silicon（M1–M4）下载 arm64 包
- Intel Mac 下载 x64 包
- 解压后双击 `start.command`；关闭终端窗口即停止

首次运行若提示无法验证开发者：右键 `start.command` → 打开 → 打开；或到「系统设置 → 隐私与安全性 → 仍要打开」。  
若提示没有访问权限：在终端运行 `bash start.command`，或 `chmod +x node start.command && ./start.command`。

### 从源码运行

```bash
git clone https://github.com/Sisyphe98/Sisyphe-Apply.git
cd Sisyphe-Apply
npm install
npm run build
npm start
# 打开 http://localhost:3000
```

开发模式：

```bash
npm install
npm run dev
# 前端 http://localhost:5173，后端 http://localhost:3000
```

## 首次使用

1. 上传**文字版** PDF 简历（简历中需包含你的 QQ / 163 / 126 邮箱），填写该邮箱授权码。
2. 填写毕业年份、每周可出勤天数、预计实习时长、最早入职时间。
3. 粘贴岗位 JD（JD 中需包含投递邮箱）。
4. 去邮箱草稿箱检查内容，确认无误后由你自己点击发送。

> 授权码不是登录密码。请先在邮箱设置中开启 IMAP/SMTP 并生成授权码：
> - QQ 邮箱：设置 → 账户 → 开启 IMAP/SMTP
> - 163 / 126：设置 → POP3/SMTP/IMAP → 开启 IMAP/SMTP

> 填过一次后，应用会把简历、授权码和补充信息保存在本机 `data` 目录；再次打开直接进入 JD 页。想重新填写，删除 `data/config.json`。

## 隐私与 AI

- **简历、授权码只在本机**：授权码存在本地 `data/config.json`，只在连接 IMAP 时使用，不回传浏览器，也不发送给 AI。
- **默认 AI 是公共接口**：使用 Pollinations（无需 Key），发送前会脱敏——姓名 / 学校 / 专业用占位符，电话 / 邮箱不发送，JD 中的邮箱替换为 `[邮箱]`。
- **可选本地模型**：设置 `AI_PROVIDER=ollama` 后走本机 Ollama，不联网，但速度较慢。
- **失败不硬凑**：公共接口失败会重试；仍失败会明确报错，不会把提示词或模板当正文写进草稿。
- **只写草稿，永不自动发送**。

## 常见问题

**Windows 提示“已保护你的电脑”？**  
便携版 exe 未做代码签名，点「更多信息」→「仍要运行」即可。安装包是 zip + `install.bat`，不会触发 exe 拦截。

**macOS 提示无法验证开发者？**  
右键 `start.command` → 打开；或到「系统设置 → 隐私与安全性 → 仍要打开」。

**双击快捷方式没反应？**  
确认 3000 端口没有被别的程序占用；安装版可运行安装目录下 `stop-app.bat` 后重试，日志在 `data\server.log`。

**数据在哪里？**  
- 安装版：`%LOCALAPPDATA%\Sisyphe Apply\data`
- 便携版：解压目录下的 `data`
- 源码运行：项目目录下的 `data`

## 高级用法（Windows）

- `scripts\install-autostart.ps1`：安装登录自启（优先任务计划；无权限时回退启动文件夹）。
- `scripts\uninstall-autostart.ps1`：移除自启。
- `open-app.bat`：桌面快捷方式入口；服务没起时自动拉起，等端口就绪再开浏览器。
- `stop-app.bat`：停止后台服务。

## 技术栈

- 前端：React 18 + Vite + TypeScript + Tailwind CSS
- 后端：Node.js + Express
- PDF 解析：pdf-parse
- AI：Pollinations 公共接口（默认，无需 Key）/ Ollama 本地模型（可选）
- 邮件：nodemailer（组装 MIME）+ imapflow（IMAP 存草稿）
- 安装/启动：Windows ZIP 安装脚本 + 登录自启 + 看门狗

## 路线图

- [x] MVP：单次投递、AI 生成、存草稿
- [x] Windows 安装包、登录自启、崩溃自动重启
- [x] Windows / macOS 便携版
- [ ] 批量处理多个 JD
- [ ] 投递记录管理 / 跟进提醒
- [ ] 代码签名安装包
- [ ] 可选托管版（OAuth，不碰授权码）

## License

MIT
