import { ListBox, ListBoxItem } from 'react-aria-components'
import { formatPrice } from '../../lib/format'
import styles from './AssetList.module.css'

/* Lista de activos con su precio de referencia. Las flechas la recorren y Enter o un clic eligen uno */
export default function AssetList({ assets, selectedId, onSelect }) {
  return (
    <ListBox
      aria-label="Activos"
      items={assets}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={selectedId == null ? [] : [selectedId]}
      onSelectionChange={(keys) => onSelect([...keys][0])}
      renderEmptyState={() => <p className={styles.empty}>Ningún activo coincide con la búsqueda.</p>}
      className={styles.list}
    >
      {(asset) => (
        <ListBoxItem
          id={asset.id}
          textValue={`${asset.symbol} ${asset.name}`}
          aria-label={`${asset.symbol}, ${asset.name}, ${formatPrice(asset.price)}`}
          className={styles.item}
        >
          <span className={styles.symbol}>{asset.symbol}</span>
          <span className={styles.name}>{asset.name}</span>
          <span className={styles.price}>{formatPrice(asset.price)}</span>
        </ListBoxItem>
      )}
    </ListBox>
  )
}
