import { cx } from '../../lib/cx'
import Spinner from '../Spinner'
import styles from './Badge.module.css'

/*
 * Etiqueta de estado general (Mercado abierto, Liquidando...).
 * tone: success | info | danger | neutral
 * indicator: dot (punto con pulso) | spinner | none
 */
export default function Badge({ tone = 'neutral', indicator = 'none', className, children }) {
  return (
    <span className={cx(styles.badge, styles[tone], className)}>
      {indicator === 'dot' && <span className={styles.dot} aria-hidden="true" />}
      {indicator === 'spinner' && <Spinner size="md" />}
      {children}
    </span>
  )
}
