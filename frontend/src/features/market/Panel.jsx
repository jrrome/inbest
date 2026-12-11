import { useId } from 'react'
import { cx } from '../../lib/cx'
import styles from './Panel.module.css'

/* Bloque de la pantalla de mercado: superficie de vidrio con su título y, a la derecha, controles opcionales */
export default function Panel({ title, actions, className, children }) {
  const titleId = useId()

  return (
    <section aria-labelledby={titleId} className={cx(styles.panel, className)}>
      <div className={styles.header}>
        <h3 id={titleId} className={styles.title}>
          {title}
        </h3>
        {actions}
      </div>
      {children}
    </section>
  )
}
