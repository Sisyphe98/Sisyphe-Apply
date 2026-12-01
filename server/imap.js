import { createRequire } from 'node:module'
import { IMAP_PROVIDERS } from './config.js'

const require = createRequire(import.meta.url)
const nodemailer = require('nodemailer')
const { ImapFlow } = require('imapflow')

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
