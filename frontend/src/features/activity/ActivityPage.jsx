import { useCallback, useState } from 'react'
import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components'
import { useSearchParams } from 'react-router'
import { useAssetCatalog } from '../../api/useAssetCatalog'
import styles from './ActivityPage.module.css'
import MovementsPanel from './MovementsPanel'
import OrdersPanel from './OrdersPanel'
import TradesPanel from './TradesPanel'

const VIEWS = [
  { id: 'ordenes', label: 'Órdenes' },
  { id: 'trades', label: 'Trades' },
  { id: 'movimientos', label: 'Movimientos' },
]

/*
 * Actividad: órdenes, trades con su liquidación y movimientos del efectivo, en pestañas. La pestaña va en
 * ?vista= para poder enlazarla y volver a ella con el botón de atrás. Solo la pestaña visible pide datos
 */
export default function ActivityPage() {
  const [params, setParams] = useSearchParams()
  const view = VIEWS.some(({ id }) => id === params.get('vista')) ? params.get('vista') : VIEWS[0].id
  const catalog = useAssetCatalog({ refreshMs: 30_000 })
  const [revision, setRevision] = useState(0)
  const refresh = useCallback(() => setRevision((n) => n + 1), [])

  return (
    <div className={styles.page}>
      <title>inbest · Actividad</title>
      <h1 className={styles.title}>Actividad</h1>

      <Tabs selectedKey={view} onSelectionChange={(key) => setParams({ vista: key })} className={styles.tabs}>
        <TabList aria-label="Actividad" items={VIEWS} className={styles.tabList}>
          {(item) => (
            <Tab id={item.id} className={styles.tab}>
              {item.label}
            </Tab>
          )}
        </TabList>
        <TabPanel id="ordenes" className={styles.panel}>
          <OrdersPanel catalog={catalog} revision={revision} onChanged={refresh} />
        </TabPanel>
        <TabPanel id="trades" className={styles.panel}>
          <TradesPanel catalog={catalog} revision={revision} />
        </TabPanel>
        <TabPanel id="movimientos" className={styles.panel}>
          <MovementsPanel revision={revision} />
        </TabPanel>
      </Tabs>
    </div>
  )
}
