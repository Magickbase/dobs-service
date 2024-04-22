import { getDataFromBtcfs } from '@/utils/api'
import { getNervapeInfoFromBtcFs } from '@/utils/parser'
import { NERVAPE_WHITELIST } from '@/utils/whitelist'
import { saveImg } from '@/utils/file'


const downloadImg = async (bgRef: string) => {
  const id = bgRef.slice('btcfs://'.length)
  const witness = await getDataFromBtcfs(bgRef)
  const data = getNervapeInfoFromBtcFs(witness)
  if (data) {
    saveImg(`${id}.png`, data.image)
    console.info(`save id ${bgRef}`)
  }
}

export const download = async () => {
  for (const bgRef of NERVAPE_WHITELIST) {
    await downloadImg(bgRef)
  }
}


