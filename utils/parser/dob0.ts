import { script } from 'bitcoinjs-lib'
import { getDataFromBtcfs } from '@/utils/api'
import { NERVAPE_WHITELIST } from '@/utils/whitelist'
import { getUnicornTraits, UnicornAttrKey } from './unicorn'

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

namespace Content {
  export interface Nervape {
    id: number
    dna: string
  }

  export interface Unicorn {
    dna: string
    cell_id: number
    block_number: number
  }
  export type DobContent = Nervape | Unicorn
}



interface Decoded {
  render_output: string,
  dob_content: Content.DobContent
}

interface RenderOutputs {
  name: string,
  traits: [{ String: string, Number: number }]
}

const is = {
  nervapeContent: (content: any): content is Content.Nervape => {
    return 'id' in content && 'dna' in content && content.id !== undefined && content.id !== null
  },

  unicornContent: (content: any): content is Content.Unicorn => {
    return 'dna' in content && 'cell_id' in content && 'block_number' in content
  },
  unicornRenderOutputs: (outputs: any): outputs is RenderOutputs => {
    return Array.isArray(outputs) && outputs.some(i => i.name === UnicornAttrKey.WuXingYinYang) && outputs.some(i => i.name === UnicornAttrKey.PrevVar)
  }
}


export const getDomainTraits = async ({ decoded, }: {
  decoded: Decoded
}): Promise<Record<string, string>> => {
  if (!decoded.dob_content) {
    return {}
  }

  if (is.nervapeContent(decoded.dob_content)) {
    return {
      dob_id: `${decoded.dob_content.id}`,
      dob_dna: decoded.dob_content.dna ?? ''
    }
  }

  if (is.unicornContent(decoded.dob_content)) {
    return {
      cell_id: `${decoded.dob_content.cell_id}`,
      block_number: `${decoded.dob_content.block_number}`,
      dob_dna: decoded.dob_content.dna ?? ''
    }
  }
  return {}
}

export const getGeneralTraits = async (outputs: Array<RenderOutputs>) => {
  if (is.unicornRenderOutputs(outputs)) {
    return await getUnicornTraits(outputs)
  }

  const traits: Record<string, string> = {}
  outputs.forEach(attribute => {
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
