import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const pdfParse = require('pdf-parse/lib/pdf-parse.js')

export async function extractPdfText(buffer) {
  const data = await pdfParse(buffer)
  const text = String(data.text || '')
    .replace(/\u0000/g, '')
    .trim()
  if (!text) {
    throw new Error('未能从 PDF 中提取文字，可能是扫描件/图片型 PDF，请换文字版简历')
  }
  return text
}
