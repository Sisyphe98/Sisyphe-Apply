const OLLAMA_URL = process.env.OLLAMA_URL || 'http://127.0.0.1:11434'
const DEFAULT_MODEL = process.env.OLLAMA_MODEL || 'qwen3:4b'
const POLLINATIONS_URL =
  process.env.POLLINATIONS_URL || 'https://text.pollinations.ai/openai'

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g

const SYSTEM = `你是一名资深的中文求职邮件写作助手。请根据「简历」和「岗位 JD」，写一封可以直接发送的中文求职邮件正文。

写作要求：
1. 从 JD 中挑出 2-3 个最核心的要求（不要面面俱到），只围绕这几条展开。
2. 从简历中挑出 2 段最匹配的经历，逐条对应 JD 要求。每段写清楚：公司/项目、角色、做了什么、方法、结果，并点明对应 JD 的哪条要求。
3. 主体写 2 段，每段 3-4 句；删除与 JD 关联弱的细节；不要逐条罗列简历，不要空话套话。
4. 开头称呼优先使用「{公司/团队}老师：」（例如「百度AI产品团队老师：」）；无法判断公司时用「尊敬的招聘负责人：」。
5. 结尾表达期待面试，并附上姓名、电话、邮箱；署名用简历中的姓名。
6. 语言正式、真诚、有细节，总字数 450-600 字，不超过 600 字；纯文本分段，不要使用 Markdown。
7. 如果提供了补充信息（毕业信息、每周可出勤天数、预计实习时长、最早入职时间），请按提供的形式自然融入正文（如「2028届」或「2024级」、「每周可出勤5天」、「可实习3个月」）。
8. 只输出 JSON：{"body": "邮件正文"}`

const SYSTEM_REDACTED =
  SYSTEM +
  `\n\n脱敏规则：简历中的 {{姓名}}、{{学校}}、{{专业}} 是占位符，请原样保留在正文中，不要替换成具体值。联系方式统一写「{{电话}} / {{邮箱}}」。不要编造简历中没有的信息（例如“已通过筛选”）。`

function chineseResume(text) {
  const idx = String(text).search(/\n\s*EDUCATION\s*\n/i)
  return idx > 0 ? String(text).slice(0, idx) : String(text)
}

function extraLinesOf(extra) {
  const grad = extra && (extra.graduationFullLabel || extra.graduationYear)
  return [
    grad ? `毕业信息：${grad}` : '',
    extra && extra.attendanceDays ? `每周可出勤天数：${extra.attendanceDays}` : '',
    extra && extra.internshipDuration ? `预计实习时长：${extra.internshipDuration}` : '',
    extra && extra.earliestStart ? `最早入职时间：${extra.earliestStart}` : '',
  ].filter(Boolean)
}

function buildPrompt({ resumeText, jd, extra }) {
  const lines = extraLinesOf(extra)
  const extraText = lines.length
    ? `\n候选人补充信息（请自然融入正文）：\n${lines.join('\n')}\n`
    : ''

  return `简历内容：
${chineseResume(resumeText)}

岗位 JD：
${jd}
${extraText}
请输出 JSON：{"body":"邮件正文"}`
}

function buildRedactedResume(resume) {
  const lines = []
  lines.push('候选人信息（以下占位符请原样保留）：')
  lines.push('姓名：{{姓名}}')
  lines.push('学校：{{学校}}')
  lines.push('专业：{{专业}}')
  lines.push('')

  const internships = resume.internships || []
  if (internships.length) {
    lines.push('实习经历：')
    for (const e of internships) {
      lines.push(`- ${e.org}｜${e.role}｜${e.start}-${e.end}`)
      for (const b of (e.bullets || []).slice(0, 8)) lines.push('  ' + b)
    }
    lines.push('')
  }

  const projects = resume.projects || []
  if (projects.length) {
    lines.push('项目经历：')
    for (const e of projects) {
      lines.push(`- ${e.org}｜${e.role}｜${e.start}-${e.end}`)
      for (const b of (e.bullets || []).slice(0, 8)) lines.push('  ' + b)
    }
    lines.push('')
  }

  const skills = resume.skills || []
  if (skills.length) {
    lines.push('技能：')
    for (const g of skills) lines.push(`${g.label}：${g.items.join('、')}`)
  }

  return lines.join('\n')
}

export function buildRedactedPrompt({ resume, jd, extra }) {
  const lines = extraLinesOf(extra)
  const extraText = lines.length
    ? `\n候选人补充信息（请自然融入正文）：\n${lines.join('\n')}\n`
    : ''

  return `候选人简历（已脱敏，占位符请原样保留）：
${buildRedactedResume(resume)}

岗位 JD：
${String(jd).replace(EMAIL_RE, '[邮箱]')}
${extraText}
请输出 JSON：{"body":"邮件正文"}`
}

function parseBody(content) {
  let parsed
  try {
    parsed = JSON.parse(content)
  } catch {
    parsed = { body: content }
  }
  return String(parsed.body || '')
    .replace(/^```[a-zA-Z]*\n?/, '')
    .replace(/```$/, '')
    .trim()
}

function deRedact(text, resume) {
  const values = {
    姓名: resume.name || '',
    学校: resume.school || '',
    专业: resume.major || '',
    电话: resume.phone || '',
    邮箱: resume.email || '',
  }
  let out = String(text)
  for (const [key, value] of Object.entries(values)) {
    out = out.split(`{{${key}}}`).join(value)
    out = out.split(`{${key}}`).join(value)
    out = out.split(`[${key}]`).join(value)
  }
  return out
}

export async function generateWithPollinations({ resumeText, jd, extra, resume }) {
  const prompt = resume
    ? buildRedactedPrompt({ resume, jd, extra })
    : buildPrompt({ resumeText, jd, extra })

  let lastError
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(POLLINATIONS_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'openai',
          messages: [
            { role: 'system', content: resume ? SYSTEM_REDACTED : SYSTEM },
            { role: 'user', content: prompt },
          ],
          temperature: 0.6,
          max_tokens: 1200,
        }),
        signal: AbortSignal.timeout(20000),
      })

      if (!res.ok) throw new Error('Pollinations 请求失败：' + res.status)
      const j = await res.json()
      const content = j.choices?.[0]?.message?.content || ''
      const parsed = parseBody(content)
      const body = resume ? deRedact(parsed, resume) : parsed
      if (!body) throw new Error('Pollinations 返回内容为空')
      return { body, model: j.model || 'pollinations' }
    } catch (e) {
      lastError = e
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, attempt * 3000))
      }
    }
  }
  throw lastError || new Error('Pollinations 请求失败')
}

export async function ollamaStatus() {
  try {
    const r = await fetch(`${OLLAMA_URL}/api/tags`, {
      signal: AbortSignal.timeout(2500),
    })
    if (!r.ok) return { available: false, models: [] }
    const j = await r.json()
    const models = (j.models || []).map((m) => m.name).filter(Boolean)
    return { available: models.length > 0, models }
  } catch {
    return { available: false, models: [] }
  }
}

function pickModel(models) {
  return (
    models.find((m) => /qwen3.*4b/i.test(m)) ||
    models.find((m) => /qwen3.*8b/i.test(m)) ||
    models.find((m) => /qwen3/i.test(m)) ||
    models.find((m) => /qwen2\.5:7b/i.test(m)) ||
    models.find((m) => /qwen2\.5/i.test(m)) ||
    models.find((m) => /qwen/i.test(m)) ||
    models[0] ||
    DEFAULT_MODEL
  )
}

export async function generateWithOllama({ resumeText, jd, extra }) {
  const status = await ollamaStatus()
  if (!status.available) throw new Error('Ollama 未运行或没有可用模型')

  const model = pickModel(status.models)
  const prompt = buildPrompt({ resumeText, jd, extra })

  const r = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: false,
      format: 'json',
      think: false,
      options: { temperature: 0.5, num_predict: 1200 },
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(300000),
  })

  if (!r.ok) {
    throw new Error(`Ollama 请求失败：${r.status}`)
  }

  const j = await r.json()
  const content = j.message?.content || ''
  const body = parseBody(content)
  if (!body) throw new Error('Ollama 返回内容为空')
  return { body, model }
}
