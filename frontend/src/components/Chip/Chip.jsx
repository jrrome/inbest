import { X } from 'lucide-react'
import { Button, Tag, TagGroup, TagList } from 'react-aria-components'
import { cx } from '../../lib/cx'
import { FieldLabel } from '../Field'
import styles from './Chip.module.css'

/*
 * Lista de chips quitables (filtros activos, personas...).
 * Las flechas recorren los chips y Supr o Retroceso quitan el enfocado.
 */
export function ChipGroup({ label, hideLabel = true, items, onRemove, renderEmptyState, className, children }) {
  return (
    <TagGroup onRemove={onRemove} className={cx(styles.group, className)}>
      <FieldLabel hidden={hideLabel}>{label}</FieldLabel>
      <TagList items={items} renderEmptyState={renderEmptyState} className={styles.list}>
        {children}
      </TagList>
    </TagGroup>
  )
}

/* textValue es lo que leen los lectores de pantalla y la búsqueda por teclado */
export function Chip({ id, textValue, startAdornment, className, children }) {
  return (
    <Tag id={id} textValue={textValue} className={cx(styles.chip, startAdornment && styles.withAdornment, className)}>
      {({ allowsRemoving }) => (
        <>
          {startAdornment}
          <span className={styles.text}>{children}</span>
          {allowsRemoving && (
            <Button slot="remove" className={styles.remove}>
              <X aria-hidden="true" />
            </Button>
          )}
        </>
      )}
    </Tag>
  )
}
