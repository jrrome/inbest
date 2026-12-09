import { ProgressBar } from 'react-aria-components'
import { cx } from '../../lib/cx'
import styles from './Spinner.module.css'

function Ring({ size }) {
  return (
    <svg className={cx(styles.ring, styles[size])} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
    </svg>
  )
}

/*
 * Con label se anuncia como barra de progreso indeterminada.
 * Sin label es decorativo: úsalo así solo cuando un texto visible ya explique la espera.
 */
export default function Spinner({ label, size = 'md', className }) {
  if (!label) {
    return (
      <span className={cx(styles.spinner, className)}>
        <Ring size={size} />
      </span>
    )
  }

  return (
    <ProgressBar isIndeterminate aria-label={label} className={cx(styles.spinner, className)}>
      <Ring size={size} />
    </ProgressBar>
  )
}
