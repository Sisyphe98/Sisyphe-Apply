import { createRequire } from 'node:module'
import { IMAP_PROVIDERS } from './config.js'

const require = createRequire(import.meta.url)
const nodemailer = require('nodemailer')
const { ImapFlow } = require('imapflow')

function bodyToHtml(body) {
  const escape = (s) =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')

  const normalized = String(body || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)

  const html = paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 14px;line-height:1.8;">${escape(p).replace(/\n/g, '<br>')}</p>`,
    )
    .join('')

  return `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;padding:0;"><div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;font-size:15px;line-height:1.8;color:#222;">${html}</div></body></html>`
}

export async function buildMime({ from, to, cc, subject, body, attachment }) {
  const transporter = nodemailer.createTransport({
    streamTransport: true,
    buffer: true,
    newline: 'unix',
  })

  const info = await transporter.sendMail({
    from,
    to,
    cc: cc || undefined,
    subject,
    text: body,
    html: bodyToHtml(body),
    attachments: attachment
      ? [
          {
            filename: attachment.filename,
            content: attachment.content,
            contentType: 'application/pdf',
          },
        ]
      : [],
  })

  return info.message
}

export async function appendDraft({ provider, email, authCode, mime }) {
  const p = IMAP_PROVIDERS[provider]
  if (!p) throw new Error('不支持的邮箱服务商：' + provider)
  if (!email || !authCode) throw new Error('未配置邮箱地址或授权码')

  const client = new ImapFlow({
    host: p.host,
    port: p.port,
    secure: p.secure,
    auth: { user: email, pass: authCode },
    logger: false,
  })

  try {
    await client.connect()
    const mailboxes = await client.list()
    const drafts =
      mailboxes.find((m) => m.specialUse === '\\Drafts') ||
      mailboxes.find((m) => /drafts|草稿/i.test(m.path))
    if (!drafts) throw new Error('未找到草稿箱文件夹')
    await client.append(drafts.path, mime, ['\\Draft'])
    return drafts.path
  } catch (e) {
    const msg = e && e.message ? e.message : String(e)
    throw new Error('邮箱操作失败（请检查授权码是否正确、是否已开启 IMAP）：' + msg)
  } finally {
    await client.logout().catch(() => {})
  }
}
