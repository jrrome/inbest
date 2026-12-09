import { ToggleButton, ToggleButtonGroup } from 'react-aria-components'
import { cx } from '../../lib/cx'
import Tooltip from '../Tooltip'
import styles from './SegmentedControl.module.css'

/*
 * Grupo de opciones excluyentes (Comprar/Vender, 1D/1S/1M/1A, tipo de gráfico).
 * items: [{ id, label, icon? }]. Con iconOnly el label se usa como nombre accesible y tooltip.
 * Las flechas mueven el foco entre opciones; siempre hay una seleccionada.
 */
export default function SegmentedControl({
  label,
  items,
  value,
  defaultValue,
  onChange,
  iconOnly = false,
  size = 'md',
  isDisabled,
  className,
}) {
  return (
    <ToggleButtonGroup
      aria-label={label}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={value !== undefined ? [value] : undefined}
      defaultSelectedKeys={defaultValue !== undefined ? [defaultValue] : undefined}
      onSelectionChange={(keys) => onChange?.([...keys][0])}
      isDisabled={isDisabled}
      className={cx(styles.group, styles[size], className)}
    >
      {items.map((item) => {
        const Icon = item.icon
        const button = (
          <ToggleButton
            key={item.id}
            id={item.id}
            aria-label={iconOnly ? item.label : undefined}
            isDisabled={item.isDisabled}
            className={cx(styles.segment, iconOnly && styles.iconOnly)}
          >
            {Icon && <Icon aria-hidden="true" />}
            {!iconOnly && item.label}
          </ToggleButton>
        )

        return iconOnly ? (
          <Tooltip key={item.id} content={item.label}>
            {button}
          </Tooltip>
        ) : (
          button
        )
      })}
    </ToggleButtonGroup>
  )
}
