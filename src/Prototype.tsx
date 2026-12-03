import { useEffect, useRef, useState, type ReactNode } from 'react'

type Screen = 1 | 2 | 3 | 4

const FONT = '"Noto Sans SC", "Microsoft YaHei", "PingFang SC", system-ui, sans-serif'

const SIDEBAR = { left: 0, top: 150, width: 350, height: 800 }
const MAIN = { left: 374, top: 150, width: 1066, height: 800 }

function useScale() {
  const [scale, setScale] = useState(1)
  useEffect(() => {
    const calc = () =>
      setScale(Math.min(window.innerWidth / 1440, window.innerHeight / 1000))
    calc()
    window.addEventListener('resize', calc)
    return () => window.removeEventListener('resize', calc)
  }, [])
  return scale
}

function Label({
  x,
  y,
  w,
  h,
  children,
  onClick,
  size = 50,
  align = 'center',
  color = '#000',
}: {
  x: number
  y: number
  w: number
  h: number
  children: ReactNode
  onClick?: () => void
  size?: number
  align?: 'center' | 'left'
  color?: string
}) {
  return (
    <div
      onClick={onClick}
      style={{ left: x, top: y, width: w, height: h }}
      className={
        'absolute flex items-center ' +
        (align === 'center' ? 'justify-center' : 'justify-start') +
        (onClick ? ' cursor-pointer select-none' : '')
      }
    >
      <span
        style={{
          fontFamily: FONT,
          fontSize: size,
          fontWeight: 700,
          lineHeight: 1,
          color,
        }}
      >
        {children}
      </span>
    </div>
  )
}

function Button({
  x,
  y,
  w,
  h,
  children,
  onClick,
  disabled,
}: {
  x: number
  y: number
  w: number
  h: number
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
}) {
  return (
    <div
      onClick={disabled ? undefined : onClick}
      style={{
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: 20,
        background: '#fff',
        border: '10px solid #000',
        opacity: disabled ? 0.5 : 1,
      }}
      className={
        'absolute flex items-center justify-center' +
        (disabled ? '' : ' cursor-pointer')
      }
    >
      <span
        style={{
          fontFamily: FONT,
          fontSize: 50,
          fontWeight: 700,
          lineHeight: 1,
          color: '#000',
        }}
      >
        {children}
      </span>
    </div>
  )
}

function GrayInput({
  x,
  y,
  value,
  onChange,
}: {
  x: number
  y: number
  value: string
  onChange: (v: string) => void
}) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        left: x,
        top: y,
        width: 335,
        height: 80,
        borderRadius: 20,
        background: '#bababa',
        fontFamily: FONT,
        fontSize: 40,
        fontWeight: 700,
      }}
      className="absolute border-0 text-center outline-none"
    />
  )
}

function Shell({
  settings,
  newApply,
  active,
  children,
}: {
  settings?: () => void
  newApply?: () => void
  active?: 'settings' | 'newApply'
  children: ReactNode
}) {
  return (
    <>
      <div
        style={{
          ...SIDEBAR,
          borderRadius: 20,
          background: '#bababa',
          border: '10px solid #000',
        }}
        className="absolute"
      />
      <div
        style={{
          ...MAIN,
          borderRadius: 20,
          background: '#fff',
          border: '10px solid #000',
        }}
        className="absolute"
      />
      <Label x={0} y={0} w={1440} h={150}>
        Sisyphe Apply
      </Label>
      <Label
        x={0}
        y={168}
        w={350}
        h={80}
        onClick={settings}
        color={active === 'settings' ? '#fff' : '#000'}
      >
        设置
      </Label>
      <Label
        x={0}
        y={262}
        w={350}
        h={80}
        onClick={newApply}
        color={active === 'newApply' ? '#fff' : '#000'}
      >
        新建投递
      </Label>
      {children}
    </>
  )
}

export default function Prototype() {
  const [screen, setScreen] = useState<Screen>(() => {
    const s = new URLSearchParams(window.location.search).get('screen')
    if (s === '2' || s === '3' || s === '4') return Number(s) as Screen
    return 1
  })
  const scale = useScale()
  const [fileName, setFileName] = useState('')
  const [authCode, setAuthCode] = useState('')
  const [jd, setJd] = useState('')
  const [resumeId, setResumeId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [booting, setBooting] = useState(true)
  const [hasSavedAuth, setHasSavedAuth] = useState(false)

  const [graduationYear, setGraduationYear] = useState('')
  const [attendanceDays, setAttendanceDays] = useState('')
  const [internshipDuration, setInternshipDuration] = useState('')
  const [earliestStart, setEarliestStart] = useState('')

  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('screen')) {
      setBooting(false)
      return
    }
    fetch('/api/profile')
      .then((r) => r.json())
      .then((p) => {
        if (p && p.hasProfile) {
          setResumeId(p.resumeId || '')
          setFileName(p.fileName || '')
          setHasSavedAuth(true)
          if (p.extra) {
            setGraduationYear(p.extra.graduationYear || '')
            setAttendanceDays(p.extra.attendanceDays || '')
            setInternshipDuration(p.extra.internshipDuration || '')
            setEarliestStart(p.extra.earliestStart || '')
          }
          setScreen(3)
        }
      })
      .catch(() => {})
      .finally(() => setBooting(false))
  }, [])

  async function nextFromStep1() {
    const file = fileRef.current?.files?.[0]
    if (!file) {
      if (resumeId) {
        setScreen(2)
        return
      }
      return setError('请先上传简历 PDF')
    }
    if (!authCode.trim() && !hasSavedAuth) return setError('请填写邮箱授权码')
    setError('')
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('resume', file)
      const r = await fetch('/api/resume', { method: 'POST', body: fd })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || '简历解析失败')
      if (!data.provider) {
        throw new Error(
          '简历里的邮箱不是 QQ/163/126，无法判断服务商。请在简历中写上你的 QQ/163/126 邮箱',
        )
      }
      setResumeId(data.resumeId)
      setScreen(2)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  async function nextFromStep2() {
    if (!jd.trim()) return setError('请粘贴岗位 JD')
    if (!resumeId) return setError('请返回上一步重新上传简历')
    setError('')
    setBusy(true)
    try {
      const r = await fetch('/api/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeId,
          jd,
          authCode,
          extra: { graduationYear, attendanceDays, internshipDuration, earliestStart },
        }),
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || '生成失败')
      setScreen(4)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  async function saveProfileAndNext() {
    try {
      await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeId,
          fileName,
          authCode: authCode || undefined,
          extra: { graduationYear, attendanceDays, internshipDuration, earliestStart },
        }),
      })
      setHasSavedAuth(true)
    } catch {}
    setScreen(3)
  }

  if (booting) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#e9e9e9] text-[16px] text-gray-500">
        加载中…
      </div>
    )
  }

  return (
    <div className="flex h-screen w-screen items-center justify-center overflow-hidden bg-[#e9e9e9]">
      <div
        style={{ width: 1440, height: 1000, transform: `scale(${scale})` }}
        className="relative bg-white"
      >
        {screen === 1 && (
          <Shell active="settings">
            <Label x={720} y={166} w={335} h={82}>
              简历上传区域
            </Label>
            <div
              onClick={() => fileRef.current?.click()}
              style={{
                left: 495,
                top: 264,
                width: 800,
                height: 250,
                borderRadius: 20,
                background: '#bababa',
              }}
              className="absolute flex cursor-pointer items-center justify-center"
            >
              {fileName && (
                <span style={{ fontFamily: FONT, fontSize: 20, color: '#333' }}>
                  {fileName}
                </span>
              )}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => setFileName(e.target.files?.[0]?.name ?? '')}
            />

            <Label x={720} y={555} w={335} h={82}>
              邮箱授权码
            </Label>
            <input
              value={authCode}
              onChange={(e) => setAuthCode(e.target.value)}
              type="password"
              placeholder={hasSavedAuth ? '已保存，留空沿用' : ''}
              style={{
                left: 495,
                top: 653,
                width: 800,
                height: 100,
                borderRadius: 20,
                background: '#bababa',
                fontFamily: FONT,
                fontSize: 40,
                fontWeight: 700,
              }}
              className="absolute border-0 text-center outline-none"
            />

            <Button
              x={773}
              y={794}
              w={243}
              h={100}
              onClick={nextFromStep1}
              disabled={busy}
            >
              {busy ? '解析中…' : '下一步'}
            </Button>
            {error && (
              <div
                style={{ left: 495, top: 910, width: 800 }}
                className="absolute text-center text-[22px] font-bold text-red-600"
              >
                {error}
              </div>
            )}
          </Shell>
        )}

        {screen === 2 && (
          <Shell active="settings">
            <Label x={475} y={218} w={335} h={80}>
              毕业年份
            </Label>
            <GrayInput x={935} y={218} value={graduationYear} onChange={setGraduationYear} />

            <Label x={443} y={342} w={400} h={82}>
              每周可出勤天数
            </Label>
            <GrayInput x={935} y={342} value={attendanceDays} onChange={setAttendanceDays} />

            <Label x={443} y={468} w={400} h={82}>
              预计实习时长
            </Label>
            <GrayInput x={935} y={470} value={internshipDuration} onChange={setInternshipDuration} />

            <Label x={443} y={594} w={400} h={82}>
              最早入职时间
            </Label>
            <GrayInput x={935} y={594} value={earliestStart} onChange={setEarliestStart} />

            <Button x={521} y={794} w={243} h={100} onClick={() => setScreen(1)}>
              上一步
            </Button>
            <Button x={981} y={794} w={243} h={100} onClick={saveProfileAndNext}>
              下一步
            </Button>
          </Shell>
        )}

        {screen === 3 && (
          <Shell active="newApply" settings={() => setScreen(1)}>
            <Label x={727} y={172} w={335} h={82}>
              实习jd粘贴
            </Label>
            <textarea
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              style={{
                left: 507,
                top: 262,
                width: 800,
                height: 500,
                borderRadius: 20,
                background: '#bababa',
                fontFamily: FONT,
                fontSize: 40,
                fontWeight: 700,
              }}
              className="absolute resize-none border-0 p-6 outline-none"
            />
            <Button
              x={773}
              y={794}
              w={243}
              h={100}
              onClick={nextFromStep2}
              disabled={busy}
            >
              {busy ? '生成中…' : '下一步'}
            </Button>
            {error && (
              <div
                style={{ left: 495, top: 910, width: 800 }}
                className="absolute text-center text-[22px] font-bold text-red-600"
              >
                {error}
              </div>
            )}
          </Shell>
        )}

        {screen === 4 && (
          <Shell active="newApply" settings={() => setScreen(1)}>
            <Label x={407} y={468} w={1000} h={82}>
              编辑完成，请至邮箱草稿箱查看！
            </Label>
            <Button
              x={773}
              y={794}
              w={243}
              h={100}
              onClick={() => {
                setJd('')
                setError('')
                setScreen(3)
              }}
            >
              新建投递
            </Button>
          </Shell>
        )}
      </div>
    </div>
  )
}
