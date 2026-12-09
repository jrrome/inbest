import { ChartCandlestick, ChartLine, ChartNoAxesColumn } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button, Select, SegmentedControl, showToast, Tooltip } from '../../components'
import { Section, Specimen } from '../Specimen'
import styles from '../ComponentsPage.module.css'

const ASSETS = [
  { id: 'BTC', label: 'BTC · Bitcoin' },
  { id: 'ETH', label: 'ETH · Ether' },
  { id: 'GLD', label: 'GLD · Oro tokenizado', description: 'Respaldado 1:1 por oro físico' },
]

const QUANTITIES = ['0,1', '0,25', '0,5', '1'].map((value) => ({ id: value, label: value }))

const SIDES = [
  { id: 'BUY', label: 'Comprar' },
  { id: 'SELL', label: 'Vender' },
]

const TIMEFRAMES = [
  { id: '1D', label: '1D' },
  { id: '1S', label: '1S' },
  { id: '1M', label: '1M' },
  { id: '1A', label: '1A' },
]

const CHART_TYPES = [
  { id: 'line', label: 'Gráfico de líneas', icon: ChartLine },
  { id: 'candles', label: 'Gráfico de velas', icon: ChartCandlestick },
  { id: 'bars', label: 'Gráfico de barras', icon: ChartNoAxesColumn },
]

/* Atajo real para que el tooltip no prometa algo que no existe */
function useBuyShortcut(onTrigger) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault()
        onTrigger()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onTrigger])
}

const announceBuy = () => showToast({ tone: 'info', title: 'Atajo Ctrl + B', description: 'Abriría el formulario de compra.' })

export default function SelectionSection() {
  const [side, setSide] = useState('BUY')
  const [asset, setAsset] = useState('BTC')
  useBuyShortcut(announceBuy)

  return (
    <Section id="seleccion" title="Selección">
      <Specimen title="Barra de órdenes" note="Composición del Figma con Select pill, SegmentedControl y tooltips.">
        <div className={styles.toolbar}>
          <Select label="Activo" hideLabel variant="pill" items={ASSETS} selectedKey={asset} onSelectionChange={setAsset} />
          <Select label="Cantidad" hideLabel variant="pill" items={QUANTITIES} defaultSelectedKey="0,25" />
          <span className={styles.toolbarDivider} aria-hidden="true" />
          <SegmentedControl label="Tipo de orden" items={SIDES} value={side} onChange={setSide} size="sm" />
          <span className={styles.toolbarDivider} aria-hidden="true" />
          <SegmentedControl label="Tipo de gráfico" items={CHART_TYPES} defaultValue="line" iconOnly size="sm" />
        </div>
      </Specimen>

      <Specimen title="Select: variante campo">
        <div className={styles.narrow}>
          <Select label="Activo" items={ASSETS} description="Solo activos con liquidez." />
        </div>
        <div className={styles.narrow}>
          <Select label="Activo" items={ASSETS} isInvalid errorMessage="Elige un activo para continuar." />
        </div>
      </Specimen>

      <Specimen title="SegmentedControl" note="Tab entra al grupo; las flechas cambian de opción.">
        <SegmentedControl label="Periodo" items={TIMEFRAMES} defaultValue="1D" />
      </Specimen>

      <Specimen title="Tooltip con atajo" note="Pulsa Ctrl + B (⌘ + B en Mac) en cualquier parte de la página.">
        <Tooltip content="Comprar" shortcut="Ctrl + B">
          <Button size="sm" onPress={announceBuy}>
            Comprar
          </Button>
        </Tooltip>
      </Specimen>
    </Section>
  )
}
