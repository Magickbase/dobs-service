import type { NextApiRequest, NextApiResponse } from 'next'
import { getDob0Traits, } from '@/utils/api'
import { getDomainTraits, getGeneralTraits } from '@/utils/parser'

const MAX_CACHE_SIZE = 1000
const cache = new Map()

const getTraits = async (result: string) => {
  let decoded: { render_output: string, dob_content: { id: number, dna: string } }
  let output: { name: string, traits: [{ String: string, Number: number }] }[]
  try {
    decoded = JSON.parse(result)
    output = JSON.parse(decoded.render_output)
  } catch {
    return null
  }
  if (!Array.isArray(output)) return null
  const traits = await getDomainTraits({ decoded })
  const generalTraits = await getGeneralTraits(output)
  return { ...traits, ...generalTraits }
}

const handler = async (req: NextApiRequest, res: NextApiResponse) => {
  if (req.method === 'OPTIONS') {
    return res.status(204).end()
  }
  // get Ip
  const ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
  console.info(`request from ${ip}`)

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
          const traits = await getTraits(dob.result)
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
