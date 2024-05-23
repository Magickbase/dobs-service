import { traitsParser, type RenderOutput, renderTextParamsParser, renderTextSvg } from '@nervina-labs/dob-render'

export enum UnicornAttrKey {
  WuXingYinYang = 'wuxing_yinyang',
  PrevVar = 'prev<%v>',
}

export const getUnicornTraits = async (outputs: Array<RenderOutput>) => {
  const { traits, indexVarRegister } = traitsParser(outputs)
  const renderOptions = renderTextParamsParser(traits, indexVarRegister)
  const svg = await renderTextSvg(renderOptions)
  const res: Record<string, string | number> = {
    media_type: 'image/svg+xml',
    asset: `0x${Buffer.from(svg).toString('hex')}`
  }
  renderOptions.items.forEach(i => {
    res[i.name] = i.text
  })
  return res
}
