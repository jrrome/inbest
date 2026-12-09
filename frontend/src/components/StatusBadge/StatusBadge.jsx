import { CircleHelp } from 'lucide-react'
import { cx } from '../../lib/cx'
import { STATUS_TONES_BY_TYPE, TONES } from './statuses'
import styles from './StatusBadge.module.css'

/*
 * Estado de una orden (type="order") o de una liquidación (type="settlement"),
 * con el valor tal y como llega del backend. El color nunca es la única pista:
 * cada estado tiene su icono y su texto. label sustituye al texto por defecto del estado.
 */
export default function StatusBadge({ type, status, label, size = 'md', className }) {
  const toneKey = STATUS_TONES_BY_TYPE[type]?.[status]
  const tone = TONES[toneKey]
  const Icon = tone?.Icon ?? CircleHelp

  return (
    <span className={cx(styles.badge, styles[toneKey ?? 'unknown'], styles[size], className)}>
      <Icon className={styles.icon} aria-hidden="true" />
      <span>{label ?? tone?.label ?? status}</span>
    </span>
  )
}
