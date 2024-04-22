import { script } from 'bitcoinjs-lib'

export const getNervapeInfoFromBtcFs = (data: string) => {
  if (!data) return null
  const res = script.decompile(Buffer.from(data, 'hex'))
  if (!res) return null
  const protocol = res[4].toString() // DOB
  const mediaType = res[6].toString() // image/png
  const image = Buffer.concat(res.slice(8, -1) as Buffer[]).toString('hex')
  return {
    protocol, mediaType, image
  }
}
