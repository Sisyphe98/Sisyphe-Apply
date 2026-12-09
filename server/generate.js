const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g

const DATE_RANGE_RE =
  /((?:19|20)\d{2}(?:[.\-/年]\d{1,2}[.\-/月]?)?)\s*[-–~至到]\s*((?:19|20)\d{2}(?:[.\-/年]\d{1,2}[.\-/月]?)?|至今)/

const HEADERS = {
  education: /^(教育背景|教育经历)$/,
  internship: /^(实习经历|工作经历)$/,
  project: /^(项目经历)$/,
  campus: /^(校园经历|校园活动|社团经历)$/,
  skills: /^(个人技能|专业技能|技能)$/,
}

const ENGLISH_HEADERS =
  /^(EDUCATION|INTERNSHIPEXPERIENCE|PROJECTEXPERIENCE|CAMPUSEXPERIENCE|SKILLS)$/

const ROLE_WORDS = [
  '产品经理', '产品运营', '产品设计', '运营', '数据分析', '用户研究', '交互设计', '视觉设计',
  '前端', '后端', '算法', '测试', '人力资源', '销售', '市场',
]

const SKILL_WORDS = [
  'Axure', 'Figma', 'Sketch', 'SQL', 'Python', 'Excel', 'PPT', 'Tableau', 'SPSS', 'Visio', 'Xmind',
  '数据分析', '用户研究', '需求分析', '原型设计', '项目管理', '文案', '运营', '增长', '沟通', '协作',
  '产品设计', '交互设计', '市场调研', '竞品分析', '数据可视化',
]

function linesOf(text) {
  return String(text).split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
}

function pickSenderEmail(text) {
  const emails = (String(text).match(EMAIL_RE) || []).map((e) => e.trim())
  const preferred = emails.find((e) => /@(qq|foxmail|163|126)\.com$/i.test(e))
  return preferred || emails[0] || ''
}

export function providerOf(email) {
  if (!email) return null
  if (/@(qq|foxmail)\.com$/i.test(email)) return 'qq'
  if (/@163\.com$/i.test(email)) return '163'
  if (/@126\.com$/i.test(email)) return '126'
  return null
}

export function extractSender(text) {
  const email = pickSenderEmail(text)
  return { email, provider: providerOf(email) }
}

function splitSections(text) {
  const lines = linesOf(text)
  const out = { education: [], internship: [], project: [], campus: [], skills: [] }
  let cur = null
  for (const raw of lines) {
    const line = raw.trim()
    const norm = line.replace(/\s+/g, '')
    if (ENGLISH_HEADERS.test(norm)) break
    let matched = false
    for (const [key, re] of Object.entries(HEADERS)) {
      if (re.test(norm)) {
        cur = key
        matched = true
        break
      }
    }
    if (matched) continue
    if (cur) out[cur].push(line)
  }
  return out
}

function parseEducation(lines) {
  const line = lines.find((l) => /大学|学院|学校/.test(l)) || ''
  if (!line) {
    return { school: '', major: '', minor: '', start: '', end: '' }
  }
  const school = (line.match(/([\u4e00-\u9fa5]{2,20}(?:大学|学院|学校))/) || [])[1] || ''
  const dm = line.match(DATE_RANGE_RE)
  const start = dm ? dm[1] : ''
  const end = dm ? dm[2] : ''

  let rest = line
  if (school) rest = rest.replace(school, ' ')
  if (dm) rest = rest.replace(dm[0], ' ')

  const minorMatch = rest.match(/辅修[：:]?\s*([^，,；;\n]+)/)
  const minor = minorMatch ? minorMatch[1].trim() : ''
  rest = rest.replace(/辅修[：:]?\s*[^，,；;\n]*/g, ' ')
  rest = rest.replace(/本科|硕士|博士|研究生|大专|学士|在读|统招|全日制/g, ' ')

  const tokens = rest
    .split(/[\s，,、；;：:（）()【】\[\]]+/)
    .filter((t) => /^[\u4e00-\u9fa5]{2,10}$/.test(t))

  return { school, major: tokens[0] || '', minor, start, end }
}

function parseEntries(lines) {
  const entries = []
  let cur = null
  for (const line of lines) {
    const dm = line.match(DATE_RANGE_RE)
    const before = dm ? line.slice(0, dm.index).trim() : ''
    const after = dm ? line.slice(dm.index + dm[0].length).trim() : ''
    const isEntry =
      dm && after === '' && before.length > 0 && before.length < 60 && !/[：:]/.test(before)

    if (isEntry) {
      const parts = before.split(/\s+/).filter(Boolean)
      cur = {
        org: parts[0] || '',
        role: parts.slice(1).join(' ').trim(),
        start: dm[1],
        end: dm[2],
        bullets: [],
      }
      entries.push(cur)
    } else if (cur && line.trim()) {
      cur.bullets.push(line.trim())
    }
  }
  return entries
}

function parseSkills(lines) {
  const groups = []
  for (const line of lines) {
    const m = line.match(/^([^：:]{2,10})[：:](.+)$/)
    if (!m) continue
    const label = m[1].trim()
    const items = m[2].split(/[，,、；;]/).map((s) => s.trim()).filter(Boolean)
    groups.push({ label, items })
  }
  return groups
}

function skillItems(groups) {
  const out = []
  for (const g of groups) {
    if (/兴趣/.test(g.label)) continue
    for (const it of g.items) {
      const clean = it.replace(/^熟练掌握|^熟练使用|^熟练|^掌握|^使用/, '').trim()
      if (clean) out.push(clean)
    }
  }
  return out
}

function guessName(lines) {
  for (const line of lines.slice(0, 10)) {
    const s = line.trim()
    if (/^[\u4e00-\u9fa5]{2,4}$/.test(s) && !/简历|个人|求职/.test(s)) return s
    const m = s.match(/姓名[：:]\s*([\u4e00-\u9fa5]{2,4})/)
    if (m) return m[1]
  }
  return ''
}

function guessPhone(text) {
  const m = String(text).match(/1[3-9]\d(?:[\s-]?\d{4}){2}/)
  return m ? m[0].replace(/[\s-]/g, '') : ''
}

function bulletFocus(bullet) {
  const m = bullet.match(/^([^：:]{2,20})[：:]/)
  return m ? m[1].trim() : ''
}

export function extractResume(text) {
  const sections = splitSections(text)
  const email = pickSenderEmail(text)
  const edu = parseEducation(sections.education)
  return {
    email,
    provider: providerOf(email),
    name: guessName(linesOf(text)),
    school: edu.school,
    major: edu.major,
    minor: edu.minor,
    phone: guessPhone(text),
    skills: parseSkills(sections.skills),
    internships: parseEntries(sections.internship),
    projects: parseEntries(sections.project),
    campus: parseEntries(sections.campus),
    text: String(text),
  }
}

const ROLE_PATTERNS = [
  /产品经理实习生|产品运营实习生|产品实习生|产品助理|产品策划|产品经理|产品运营|产品岗|产品/,
  /数据分析实习生|数据运营实习生|数据分析|数据运营/,
  /运营实习生|内容运营|用户运营|活动运营|新媒体运营|运营/,
  /市场营销实习生|市场实习生|市场营销|市场/,
  /战略分析实习生|战略分析|商业分析实习生|商业分析/,
  /行业研究实习生|研究实习生|行业研究/,
  /交互设计实习生|视觉设计实习生|设计实习生|交互设计|视觉设计/,
  /前端开发|后端开发|算法|测试|开发实习生/,
]

function matchRole(s) {
  for (const re of ROLE_PATTERNS) {
    const m = String(s).match(re)
    if (m) return m[0]
  }
  return ''
}

function cleanPosition(s) {
  return String(s)
    .replace(/[「」『』【】\[\]（）()]/g, '')
    .replace(/^(急招|诚招|招聘|招募|岗位名称|职位名称|岗位|职位)[：:\s]*/, '')
    .replace(/[，,。；;].*$/, '')
    .trim()
}

function extractPosition(text) {
  const lines = linesOf(text)

  // 标题优先：JD 前 5 行里找岗位关键词，避免正文里的「运营」抢占
  for (const line of lines.slice(0, 5)) {
    const role = matchRole(line)
    if (role) return cleanPosition(role)
  }

  // 显式「招聘/岗位/职位：」行
  const labelRe = /(?:招聘|招募|岗位|职位|岗位名称|职位名称)[：:\s]*([^\n，,。；;]{2,30})/g
  let m
  while ((m = labelRe.exec(text))) {
    const candidate = m[1].trim()
    if (/职责|要求|描述|内容|地点|薪资|待遇|邮箱|时间/.test(candidate)) continue
    const role = matchRole(candidate)
    if (role) return cleanPosition(role)
    if (/实习生|经理|运营|分析|设计|开发|研究|市场/.test(candidate)) {
      return cleanPosition(candidate)
    }
  }

  // 兜底：只看前 10 行，不再全篇扫，避免把正文里的「运营」当岗位
  for (const line of lines.slice(0, 10)) {
    const role = matchRole(line)
    if (role) return cleanPosition(role)
  }
  return ''
}

export function extractJd(jd) {
  const text = String(jd)
  const emails = (text.match(EMAIL_RE) || []).map((e) => e.trim())
  const recipient =
    emails.find((e) => /@(qq|foxmail|163|126)\.com$/i.test(e)) || emails[0] || ''

  const ccMatch = text.match(/(?:抄送|cc|CC)[：:\s]*([^\n。；;]+)/)
  const cc = ccMatch ? (ccMatch[1].match(EMAIL_RE) || []).join(', ') : ''

  const position = extractPosition(text) || '该岗位'

  const company =
    (text.match(/([\u4e00-\u9fa5]{2,20}(?:有限公司|公司|集团|科技|网络|信息))/) || [])[1] || ''
  const keywords = SKILL_WORDS.filter((w) => text.toLowerCase().includes(w.toLowerCase()))

  return { recipient, cc, position, company, keywords }
}

function toYear(value) {
  const m = String(value || '').match(/(\d{2,4})/)
  if (!m) return null
  let year = Number(m[1])
  if (m[1].length === 2) year += 2000
  return year
}

function toClass(value) {
  const year = toYear(value)
  return year ? String(year).slice(-2) + '届' : ''
}

function toGrade(value) {
  const year = toYear(value)
  return year ? String(year - 4).slice(-2) + '级' : ''
}

function fullClass(value) {
  const year = toYear(value)
  return year ? year + '届' : ''
}

function fullGrade(value) {
  const year = toYear(value)
  return year ? year - 4 + '级' : ''
}

function normalizeAttendance(value) {
  const s = String(value || '').trim()
  if (!s) return ''
  if (/^\d+(?:\.\d+)?\s*$/.test(s)) return s.replace(/\s+/g, '') + '天'
  return s
}

function normalizeDuration(value) {
  const s = String(value || '').trim()
  if (!s) return ''
  if (/^\d+(?:\.\d+)?\s*$/.test(s)) return s.replace(/\s+/g, '') + '个月'
  return s
}

function detectGraduationMode(jd) {
  const text = String(jd || '')
  const fmt = extractFormat(text, 'subject') || extractFormat(text, 'attachment') || ''
  if (/年级|[xX]{1,2}级|\d{2}级/.test(fmt)) return 'grade'
  if (/[xX]{1,2}届|\d{2}届/.test(fmt)) return 'class'
  if (/[xX]{1,2}级|\d{2}级/.test(text)) return 'grade'
  if (/[xX]{1,2}届|\d{2}届/.test(text)) return 'class'
  return 'class'
}

export function normalizeExtra(jd, extra) {
  const e = extra || {}
  const mode = detectGraduationMode(jd)
  const graduationYear = String(e.graduationYear || '').trim()
  return {
    ...e,
    graduationYear,
    graduationMode: mode,
    graduationClass: toClass(graduationYear),
    graduationGrade: toGrade(graduationYear),
    graduationFullLabel:
      mode === 'grade' ? fullGrade(graduationYear) : fullClass(graduationYear),
    attendanceDays: normalizeAttendance(e.attendanceDays),
    internshipDuration: normalizeDuration(e.internshipDuration),
    earliestStart: String(e.earliestStart || '').trim(),
  }
}

function fillTokens(template, resume, position, extra) {
  let out = String(template)
  const e = extra || {}
  const grad = e.graduationYear || ''
  const att = normalizeAttendance(e.attendanceDays)
  const dur = normalizeDuration(e.internshipDuration)
  const start = e.earliestStart || ''
  const cls = e.graduationClass || toClass(grad)
  const grade = e.graduationGrade || toGrade(grad)

  const tokens = [
    ['每周可实习天数', att ? `每周可实习${att}` : ''],
    ['每周可出勤天数', att ? `每周可出勤${att}` : ''],
    ['每周出勤天数', att ? `每周出勤${att}` : ''],
    ['每周可出勤', att ? `每周可出勤${att}` : ''],
    ['每周出勤', att ? `每周出勤${att}` : ''],
    ['最早入职时间', start ? `最早入职时间${start}` : ''],
    ['最早到岗时间', start ? `最早到岗时间${start}` : ''],
    ['预期实习时长', dur ? `预期实习时长${dur}` : ''],
    ['预计实习时长', dur ? `预计实习时长${dur}` : ''],
    ['可实习时长', dur ? `可实习${dur}` : ''],
    ['实习时长', dur ? `实习时长${dur}` : ''],
    ['出勤天数', att ? `出勤天数${att}` : ''],
    ['出勤时间', att ? `出勤时间${att}` : ''],
    ['可到岗时间', start ? `可到岗时间${start}` : ''],
    ['到岗时间', start ? `到岗时间${start}` : ''],
    ['入职时间', start ? `入职时间${start}` : ''],
    ['毕业年份', grad ? `毕业年份${grad}` : ''],
    ['毕业时间', grad ? `毕业时间${grad}` : ''],
    ['姓名', resume.name || ''],
    ['名字', resume.name || ''],
    ['学校', resume.school || ''],
    ['院校', resume.school || ''],
    ['专业', resume.major || ''],
    ['年级', grade],
    ['应聘岗位', position || ''],
    ['应聘职位', position || ''],
    ['岗位', position || ''],
    ['职位', position || ''],
  ]

  for (let i = 0; i < tokens.length; i++) {
    out = out.split(tokens[i][0]).join(`\u0000${i}\u0000`)
  }

  out = out.replace(/[xX]{1,2}届/g, cls)
  out = out.replace(/[xX]{1,2}级/g, grade)
  out = out.replace(/[XxＸｘ]{2}\s*(?:岗位|职位|岗)/g, position || '')
  out = out.replace(/[XxＸｘ]{2}/g, position || '')

  for (let i = 0; i < tokens.length; i++) {
    out = out.split(`\u0000${i}\u0000`).join(tokens[i][1])
  }

  return out
}

function cleanSeparators(s) {
  return String(s)
    .replace(/[-+_]{2,}/g, (m) => m[0])
    .replace(/^[-+_\s]+|[-+_\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function firstMatch(text, regexes) {
  for (const re of regexes) {
    const m = text.match(re)
    if (m && m[1]) return m[1].trim()
  }
  return ''
}

function extractFormat(text, kind) {
  const combined = firstMatch(text, [
    /(?:邮件|email)[\s&及和、]*(?:主题|标题)?[\s&及和、]*(?:简历)?(?:命名|名称|文件名)[^：:\n]{0,15}[：:]\s*([^\n。；;]+)/i,
    /(?:邮件|email)[\s&及和、]*(?:主题|标题)?[\s&及和、]*(?:简历)?\s*(?:命名|名称|文件名)\s*(?:为|是|请按|按照|按)\s*[「『』【]?([^\n。；;」』】]+)/i,
  ])
  if (combined) return combined

  if (kind === 'subject') {
    return firstMatch(text, [
      /(?:邮件)?(?:主题|标题)[^：:\n]{0,15}[：:]\s*([^\n。；;]+)/,
      /(?:邮件)?(?:主题|标题)\s*(?:请按|按照|按|为|是)\s*[「『【]?([^\n。；;」』】]+)/,
    ])
  }

  return firstMatch(text, [
    /(?:简历|附件|文件)?(?:命名|名称|文件名)[^：:\n]{0,15}[：:]\s*([^\n。；;]+)/,
    /(?:简历|附件|文件)?\s*(?:请)?(?:命名|名称|文件名)\s*(?:为|是|请按|按照|按)\s*[「『』【]?([^\n。；;」』】]+)/,
  ])
}

function fallbackSubject(position, resume, extra) {
  const e = extra || {}
  const att = normalizeAttendance(e.attendanceDays)
  const dur = normalizeDuration(e.internshipDuration)
  const cls = e.graduationClass || toClass(e.graduationYear)
  const parts = [
    position && position !== '该岗位' ? position : '',
    resume.name || '',
    resume.school || '',
    cls,
    att ? `每周可出勤${att}` : '',
    dur ? `实习时长${dur}` : '',
  ]
    .map((s) => String(s || '').trim())
    .filter(Boolean)
  return parts.length ? parts.join('+') : `应聘${position || '岗位'}`
}

function fallbackAttachmentBase(resume, extra) {
  const e = extra || {}
  const cls = e.graduationClass || toClass(e.graduationYear)
  const parts = [resume.name || '', resume.school || '', cls]
    .map((s) => String(s || '').trim())
    .filter(Boolean)
  return parts.length ? parts.join('+') : '简历'
}

export function buildSubject(jd, resume, position, extra) {
  const text = String(jd)
  const fmt = extractFormat(text, 'subject')
  if (!fmt) {
    return fallbackSubject(position, resume, extra)
  }

  let out = fmt
  out = out.replace(/[「」『』“”"']/g, '')
  out = out.replace(/^[请按按照用：:\s]+/, '')
  out = out.replace(/[，,。；;\s]*(?:格式|要求)$/g, '').trim()
  out = fillTokens(out, resume, position, extra).trim()
  out = cleanSeparators(out)
  return out || fallbackSubject(position, resume, extra)
}

export function buildCoverLetter({ resume, jd, extra }) {
  const name = resume.name || '同学'
  const school = resume.school || ''
  const major = resume.major || ''
  const minor = resume.minor || ''
  const position = jd.position || '该岗位'
  const company = jd.company || ''
  const e = extra || {}
  const gradLabel = e.graduationFullLabel || (e.graduationYear ? `${e.graduationYear}届` : '')
  const att = normalizeAttendance(e.attendanceDays)
  const dur = normalizeDuration(e.internshipDuration)
  const start = e.earliestStart || ''

  const majorText = major
    ? ` ${major}${minor ? '（辅修' + minor + '）' : ''}专业`
    : ''

  const edu = school
    ? `我是${name}，${school}${majorText}${gradLabel ? ' ' + gradLabel : ''}学生。`
    : `我是${name}。`

  const internships = (resume.internships || []).slice(0, 3)
  const internSentences = internships.map((e) => {
    const foci = e.bullets.map(bulletFocus).filter(Boolean).slice(0, 3)
    const focusText = foci.length ? '，负责' + foci.join('、') : ''
    return `在${e.org}担任${e.role}${focusText}`
  })
  const internText = internSentences.length
    ? `我有${internships.length}段相关实习经历：${internSentences.join('；')}。`
    : ''

  const project = (resume.projects || [])[0]
  const projectText = project
    ? `此外，我在「${project.org}」项目中担任${project.role}${
        project.bullets[0] ? '，负责' + bulletFocus(project.bullets[0]) : ''
      }。`
    : ''

  const skills = skillItems(resume.skills || []).slice(0, 6)
  const skillText = skills.length ? `技能方面，我的能力包括${skills.join('、')}。` : ''

  const availability = [
    att ? `每周可出勤${att}` : '',
    dur ? `可实习${dur}` : '',
    start ? `最早${start}入职` : '',
  ]
    .filter(Boolean)
    .join('，')
  const availabilityText = availability ? `时间安排上，${availability}。` : ''

  const subject = fallbackSubject(position, resume, e)

  const body = `尊敬的招聘负责人：

您好！

${edu}看到${company ? '贵公司（' + company + '）' : '贵公司'}正在招聘${position}，我非常感兴趣。

${internText}

${projectText}${skillText}${availabilityText ? ' ' + availabilityText : ''}

我相信这些经历与${position}的要求高度匹配，能够快速上手并为团队创造价值。期待有机会与您进一步沟通。

我的联系方式：${resume.email}${resume.phone ? ' / ' + resume.phone : ''}。

此致
敬礼

${name}
${new Date().toLocaleDateString('zh-CN')}`

  return { subject, body: body.replace(/\n{3,}/g, '\n\n') }
}

export function buildAttachmentName(jd, resume, position, extra) {
  const text = String(jd)
  const fmt = extractFormat(text, 'attachment')
  if (!fmt) {
    const base = fallbackAttachmentBase(resume, extra)
      .replace(/[（）()【】\[\]<>《》「」『』“”"']/g, '')
      .replace(/[\\/:*?"|]/g, '-')
      .replace(/\s+/g, ' ')
      .trim()
    return base + '.pdf'
  }

  let out = fmt
  out = out.replace(/[「」『』“”"']/g, '')
  out = out.replace(/^[请按按照用：:\s]+/, '')
  out = out.replace(/[，,。；;\s]*(?:格式|要求)$/g, '').trim()
  out = fillTokens(out, resume, position, extra)

  out = out
    .replace(/[（）()【】\[\]<>《》「」『』“”"']/g, '')
    .replace(/[\\/:*?"|]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
  out = cleanSeparators(out)

  if (!out || /[简历格式要求命名]/.test(out)) return '简历.pdf'
  return out.toLowerCase().endsWith('.pdf') ? out : out + '.pdf'
}
