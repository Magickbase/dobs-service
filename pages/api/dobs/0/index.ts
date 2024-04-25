import type { NextApiRequest, NextApiResponse } from 'next'
import { getDataFromBtcfs, getDob0Traits } from '@/utils/api'
import { getNervapeInfoFromBtcFs } from '@/utils/parser/dob0'
import { NERVAPE_WHITELIST } from '@/utils/whitelist'

const MAX_CACHE_SIZE = 1000
const cache = new Map()

const getNervapeTraits = async (result: string) => {
  let decoded: { render_output: string, dob_content: { id: number, dna: string } }
  let output: { name: string, traits: [{ String: string, Number: number }] }[]
  try {
    decoded = JSON.parse(result)
    output = JSON.parse(decoded.render_output)
  } catch {
    return null
  }
  if (!Array.isArray(output)) return null
  const traits: Record<string, string> = decoded.dob_content ? {
    dob_id: decoded.dob_content.id !== undefined && decoded.dob_content.id !== null ? `${decoded.dob_content.id}` : '',
    dob_dna: decoded.dob_content.dna ?? ''
  } : {}
  output.forEach(attribute => {
    traits[attribute.name] = Object.values(attribute.traits[0]).toString()
  })
  const type = traits['prev.type']
  const bgRef = traits['prev.bg']
  if (type === 'image' && bgRef.startsWith('btcfs://')) {
    const id = bgRef.slice('btcfs://'.length)
    const witness = await getDataFromBtcfs(id)
    const data = getNervapeInfoFromBtcFs(witness)
    if (data) {
      traits['protocol'] = data.protocol
      traits['media_type'] = data.mediaType
      traits['asset'] = NERVAPE_WHITELIST.includes(bgRef) ? `${process.env.STATIC_FILE_SERVICE}/nervape/${id}.png` : `0x${data.image}`
    }
  }
  return traits
}

const handler = async (req: NextApiRequest, res: NextApiResponse) => {
  if (req.method === 'OPTIONS') {
    return res.status(204).end()
  }

  const payload = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  const ids: string[] = payload.ids?.split(',') ?? []

  if (!Array.isArray(ids)) {
    throw new Error('ids must be an array')
  }

  if (cache.size > MAX_CACHE_SIZE) {
    Object.keys(cache).slice(30).forEach(key => cache.delete(key))
  }

  const missingIds = ids.filter(id => !cache.has(id))

  if (missingIds.length) {
    const data = await getDob0Traits(missingIds).catch(() => [])
    await Promise.allSettled(missingIds.map(async (id, i) => {
      try {
        const dob = data[i]
        if (dob.result) {
          const traits = await getNervapeTraits(dob.result)
          if (!traits) return
          cache.set(id, traits)
        }
      } catch (e) {
        console.error(e)

      }
    }))
  }

  const dobs = ids.map(id => cache.get(id))

  res.status(200).json({ dobs })

}

export default handler
