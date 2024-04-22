const DOB0_DECODER_URL = process.env.DOB0_DECODER_ENDPOINT
const BTC_ENDPOINT = process.env.BTC_ENDPOINT

export const getDob0Traits = async (ids: string[]) => {
  if (!DOB0_DECODER_URL) {
    return []
  }

  const body = ids.map((id, idx) => ({
    id: idx,
    jsonrpc: '2.0',
    method: 'dob_decode',
    params: [id.replace(/^0x/, '')]
  }))

  const res = await fetch(DOB0_DECODER_URL, {
    method: "POST",
    headers: {
      'content-type': "application/json"
    },
    body: JSON.stringify(body)
  })
    .then(r => r.json())
    .catch((e) => {
      if (e instanceof Error) {
        console.error(e)
      }
      return []
    })
  return res
}

export const getDataFromBtcfs = async (id: string) => {
  const [txid, idx] = id.split('i')
  const btcTx = await fetch(`${BTC_ENDPOINT}`, {
    method: "POST",
    headers: {
      'content-type': "application/json"
    },
    redirect: 'follow',
    body: JSON.stringify({
      jsonrpc: "2.0",
      method: "getrawtransaction",
      params: [txid, 1]
    })
  }).then(res => res.json()).then(res => res.result).catch((e) => {
    console.error(e)
    return null
  })
  const vin = btcTx?.vin[+idx]
  if (!vin) return null
  const witness = vin.txinwitness[1]
  if (!witness) return null
  return witness
}
