import { script, opcodes } from 'bitcoinjs-lib'
import { getDataFromBtcfs } from '@/utils/api'
import { NERVAPE_WHITELIST } from '@/utils/whitelist'
import { getUnicornTraits, UnicornAttrKey } from './unicorn'

interface Resource {

  protocol: string, mediaType: string, image: string
}

// Image info is wrapped between OP_IF and OP_ENDIF
export const getNervapeInfoFromBtcFs = (data: string) => {
  if (!data) return null
  const res = script.decompile(Buffer.from(data, 'hex'))
  if (!res) return null

  const resources: Array<Resource> = []

  let elm: Array<Buffer> | null = null

  res.forEach(v => {
    if (v === opcodes.OP_IF) {
      elm = []
      return
    }
    if (!elm) return

    if (v === opcodes.OP_ENDIF) {
      const protocol = elm[0].toString() // DOB
      const mediaType = elm[1].toString() // image/png
      const image = Buffer.concat(elm.slice(2)).toString('hex')
      resources.push({ protocol, mediaType, image })
      // parse
      elm = null
      return
    }
    if (typeof v === 'number') return

    elm.push(v)
  })
  if (resources.length === 0) return null
  return resources[0]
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
    return content && typeof content === 'object' && 'id' in content && 'dna' in content && content.id !== undefined && content.id !== null
  },

  unicornContent: (content: any): content is Content.Unicorn => {
    return content && typeof content === 'object' && 'dna' in content && 'cell_id' in content && 'block_number' in content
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

  if (type !== 'image') {
    return traits
  }

  const bgRef = traits['prev.bg']
  switch (true) {
    case bgRef.startsWith('btcfs://'): {
      const id = bgRef.slice('btcfs://'.length)
      const witness = await getDataFromBtcfs(id)
      const data = getNervapeInfoFromBtcFs(witness)
      if (data) {
        traits['protocol'] = data.protocol
        traits['media_type'] = data.mediaType
        traits['asset'] = NERVAPE_WHITELIST.includes(bgRef) ? `${process.env.STATIC_FILE_SERVICE}/nervape/${id}.png` : `0x${data.image}`
      }
      break
    }
    case bgRef.startsWith('https://'): {
      traits['asset'] = bgRef
      break
    }
    default: {
      // ignore
    }
  }
  return traits
}
