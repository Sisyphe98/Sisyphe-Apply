import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

export const DATA_DIR = path.join(ROOT, 'data')
export const CONFIG_FILE = path.join(DATA_DIR, 'config.json')
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')

export const IMAP_PROVIDERS = {
  qq: { host: 'imap.qq.com', port: 993, secure: true, label: 'QQ 邮箱' },
  '163': { host: 'imap.163.com', port: 993, secure: true, label: '163 邮箱' },
  '126': { host: 'imap.126.com', port: 993, secure: true, label: '126 邮箱' },
}

export function readConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'))
  } catch {
    return {}
  }
}

export function writeConfig(cfg) {
  fs.mkdirSync(DATA_DIR, { recursive: true })
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8')
}
