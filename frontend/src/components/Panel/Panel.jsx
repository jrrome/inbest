import { useId } from 'react'
import { cx } from '../../lib/cx'
import styles from './Panel.module.css'

/*
 * Bloque de una pantalla: superficie de vidrio con su título y, a la derecha, controles opcionales.
 * level es el nivel del título (h2, h3...), que depende de lo que haya por encima en la pantalla
 */
export default function Panel({ title, level = 3, actions, className, children }) {
  const titleId = useId()
  const Heading = `h${level}`

  return (
    <section aria-labelledby={titleId} className={cx(styles.panel, className)}>
      <div className={styles.header}>
        <Heading id={titleId} className={styles.title}>
          {title}
        </Heading>
        {actions}
      </div>
      {children}
    </section>
  )
}
