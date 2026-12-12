import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiFetch } from './client'
import { useApiData } from './useApiData'

/* Los activos son pocos: se piden todos de una vez */
const ASSETS_PATH = '/api/assets?size=100'

/* Un token no cambia, así que cada uno se pide una sola vez por sesión. Si falla, se olvida para reintentarlo */
const tokenRequests = new Map()

function loadToken(tokenId) {
  if (!tokenRequests.has(tokenId)) {
    const request = apiFetch(`/api/tokens/${tokenId}`).catch((error) => {
      tokenRequests.delete(tokenId)
      throw error
    })
    tokenRequests.set(tokenId, request)
  }
  return tokenRequests.get(tokenId)
}

/*
 * Catálogo de activos para las pantallas que solo reciben assetId (posiciones, órdenes, trades).
 * byId da el activo con su símbolo, nombre y precio; decimalsFor(assetId) los decimales de su token,
 * que hacen falta para enseñar cantidades y son undefined hasta que llegan
 */
export function useAssetCatalog({ refreshMs } = {}) {
  const assets = useApiData(ASSETS_PATH, { refreshMs })
  const [decimals, setDecimals] = useState(() => new Map())
  const list = assets.data?.content

  useEffect(() => {
    if (!list) return undefined
    let active = true
    for (const tokenId of new Set(list.map((asset) => asset.tokenId))) {
      loadToken(tokenId)
        .then((token) => {
          if (!active) return
          setDecimals((current) =>
            current.get(tokenId) === token.decimals ? current : new Map(current).set(tokenId, token.decimals),
          )
        })
        .catch(() => {})
    }
    return () => {
      active = false
    }
  }, [list])

  const byId = useMemo(() => new Map((list ?? []).map((asset) => [asset.id, asset])), [list])
  const decimalsFor = useCallback(
    (assetId) => {
      const asset = byId.get(assetId)
      return asset ? decimals.get(asset.tokenId) : undefined
    },
    [byId, decimals],
  )

  return { byId, decimalsFor }
}
