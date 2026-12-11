import { useMemo, useState } from 'react'
import { useApiData } from '../../api/useApiData'
import { SearchField } from '../../components'
import AssetDetail from './AssetDetail'
import AssetList from './AssetList'
import DataState from './DataState'
import styles from './MarketPage.module.css'

/* Los activos son pocos: se piden todos de una vez y se buscan aquí, por símbolo o nombre */
const ASSETS_PATH = '/api/assets?size=100'

function matches(asset, search) {
  const text = search.trim().toLowerCase()
  return !text || asset.symbol.toLowerCase().includes(text) || asset.name.toLowerCase().includes(text)
}

export default function MarketPage() {
  const assets = useApiData(ASSETS_PATH, { refreshMs: 15_000 })
  const [selectedId, setSelectedId] = useState(null)
  const [search, setSearch] = useState('')

  const sorted = useMemo(
    () => [...(assets.data?.content ?? [])].sort((a, b) => a.symbol.localeCompare(b.symbol)),
    [assets.data],
  )
  const visible = sorted.filter((asset) => matches(asset, search))
  const selected = sorted.find((asset) => asset.id === selectedId) ?? sorted[0]

  return (
    <div className={styles.page}>
      <title>inbest · Mercado</title>
      <h1 className={styles.title}>Mercado</h1>

      <div className={styles.layout}>
        <section aria-labelledby="activos" className={styles.assets}>
          <h2 id="activos" className={styles.assetsTitle}>
            Activos
          </h2>
          <SearchField label="Buscar activo" placeholder="Buscar activo" value={search} onChange={setSearch} />
          <DataState
            query={assets}
            loadingLabel="Cargando los activos"
            errorText="No se han podido cargar los activos."
            isEmpty={(page) => page.content.length === 0}
            emptyText="Todavía no hay activos. Los crea un administrador."
          >
            {() => <AssetList assets={visible} selectedId={selected?.id} onSelect={setSelectedId} />}
          </DataState>
        </section>

        {selected && <AssetDetail key={selected.id} asset={selected} />}
      </div>
    </div>
  )
}
