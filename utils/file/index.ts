import fs from 'node:fs'
import path from 'node:path'

const PATH = path.resolve(process.cwd(), 'public')

export const saveImg = (name: string, hex: string) => {
  const buf = Buffer.from(hex, 'hex')
  const dir = path.join(PATH, 'nervape', name)
  if (fs.existsSync(dir)) return
  fs.writeFileSync(dir, buf)
}
