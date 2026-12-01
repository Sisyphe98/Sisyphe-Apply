import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import multer from 'multer'
import { fileURLToPath } from 'node:url'
import { UPLOAD_DIR, readConfig, writeConfig } from './config.js'
import { extractPdfText } from './pdf.js'
import { extractResume, extractSender, extractJd, buildCoverLetter, buildAttachmentName, buildSubject, normalizeExtra } from './generate.js'
import { generateWithPollinations, generateWithOllama } from './ai.js'
import { buildMime, appendDraft } from './imap.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DIST = path.join(ROOT, 'dist')

fs.mkdirSync(UPLOAD_DIR, { recursive: true })

const app = express()
app.use(express.json({ limit: '25mb' }))

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname) || '.pdf'
      cb(null, `${crypto.randomUUID()}${ext}`)
    },
  }),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/\.pdf$/i.test(file.originalname) || file.mimetype === 'application/pdf') {
      cb(null, true)
    } else {
      cb(new Error('只支持 PDF 文件'))
    }
  },
})

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, name: 'Sisyphe Apply', time: new Date().toISOString() })
})

app.get('/api/profile', (_req, res) => {
  const c = readConfig()
  const resumeId = c.resumeId ? path.basename(String(c.resumeId)) : ''
  const hasResume = Boolean(
    resumeId && fs.existsSync(path.join(UPLOAD_DIR, resumeId)),
  )
  res.json({
    hasProfile: Boolean(hasResume && c.authCode),
    resumeId: hasResume ? resumeId : '',
    fileName: c.fileName || '',
    extra: c.extra || {},
  })
})

app.post('/api/profile', (req, res) => {
  const { resumeId, fileName, authCode, extra } = req.body || {}
  const c = readConfig()
  if (resumeId) c.resumeId = path.basename(String(resumeId))
  if (fileName) c.fileName = String(fileName)
  if (authCode) c.authCode = String(authCode)
  if (extra && typeof extra === 'object') c.extra = extra
  writeConfig(c)
  res.json({ ok: true })
})

app.post(
  '/api/resume',
  (req, res, next) => {
    upload.single('resume')(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message })
      next()
    })
  },
  async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ error: '请上传 PDF 简历' })
      const buffer = fs.readFileSync(req.file.path)
      const text = await extractPdfText(buffer)
      const sender = extractSender(text)
      res.json({
        resumeId: path.basename(req.file.path),
        fileName: req.file.originalname,
        text,
        senderEmail: sender.email,
        provider: sender.provider,
      })
    } catch (e) {
      res.status(400).json({ error: e.message })
    }
  },
)

app.post('/api/apply', async (req, res) => {
  try {
    const { resumeId, jd, authCode, extra } = req.body || {}
    if (!resumeId) return res.status(400).json({ error: '缺少简历，请重新上传' })
    if (!jd || !String(jd).trim()) return res.status(400).json({ error: '请粘贴岗位 JD' })

    const cfg = readConfig()
    const pass = String(authCode || '').trim() || cfg.authCode || ''
    if (!pass) {
      return res.status(400).json({ error: '请填写邮箱授权码' })
    }
    if (String(authCode || '').trim() && cfg.authCode !== pass) {
      cfg.authCode = pass
      writeConfig(cfg)
    }

    const pdfPath = path.join(UPLOAD_DIR, path.basename(resumeId))
    if (!fs.existsSync(pdfPath)) {
      return res.status(400).json({ error: '简历文件已失效，请重新上传' })
    }
    const pdfBuffer = fs.readFileSync(pdfPath)
    const resumeText = await extractPdfText(pdfBuffer)

    const resume = extractResume(resumeText)
    if (!resume.email) {
      return res.status(400).json({ error: '简历中没有找到你的邮箱，请补充后再试' })
    }
    if (!resume.provider) {
      return res.status(400).json({
        error: '简历中的邮箱不是 QQ/163/126，无法判断邮箱服务商。请在简历中写上你的 QQ/163/126 邮箱',
      })
    }

    const jdFacts = extractJd(String(jd))
    if (!jdFacts.recipient) {
      return res.status(400).json({ error: 'JD 中没有找到投递邮箱，请确认 JD 中包含收件邮箱地址' })
    }

    const normalizedExtra = normalizeExtra(String(jd), extra)
    const subject = buildSubject(String(jd), resume, jdFacts.position, normalizedExtra)
    let body = ''
    let engine = 'template'
    const preferLocal = process.env.AI_PROVIDER === 'ollama'
    if (preferLocal) {
      try {
        const ai = await generateWithOllama({ resumeText, jd: String(jd), extra: normalizedExtra })
        if (ai.body) {
          body = ai.body
          engine = ai.model
        }
      } catch (e) {
        console.error('[ollama]', e.message)
      }
    } else {
      try {
        const ai = await generateWithPollinations({
          resumeText,
          jd: String(jd),
          extra: normalizedExtra,
          resume,
        })
        if (ai.body) {
          body = ai.body
          engine = 'pollinations:' + ai.model
        }
      } catch (e) {
        console.error('[pollinations]', e.message)
      }
    }
    if (!body && process.env.AI_PROVIDER === 'template') {
      body = buildCoverLetter({ resume, jd: jdFacts, extra: normalizedExtra }).body
      engine = 'template'
    }
    if (!body) {
      return res.status(502).json({ error: 'AI 生成失败（公共接口繁忙），请稍后重试' })
    }
    console.log(`[apply] engine=${engine} chars=${body.length}`)

    const attachmentName = buildAttachmentName(String(jd), resume, jdFacts.position, normalizedExtra)

    const mime = await buildMime({
      from: resume.email,
      to: jdFacts.recipient,
      cc: jdFacts.cc,
      subject,
      body,
      attachment: { filename: attachmentName, content: pdfBuffer },
    })

    const draftsPath = await appendDraft({
      provider: resume.provider,
      email: resume.email,
      authCode: pass,
      mime,
    })

    res.json({
      ok: true,
      subject,
      sender: resume.email,
      recipient: jdFacts.recipient,
      position: jdFacts.position,
      draftsPath,
      engine,
    })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
})

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST))
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST, 'index.html'))
  })
}

const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  console.log(`[Sisyphe Apply] http://localhost:${PORT}`)
})
