import styles from './ComponentsPage.module.css'

export function Section({ id, title, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={styles.section}>
      <h2 id={`${id}-title`} className={styles.sectionTitle}>
        {title}
      </h2>
      {children}
    </section>
  )
}

export function Specimen({ title, note, column = false, children }) {
  return (
    <div className={styles.specimen}>
      <div className={styles.specimenHeader}>
        <h3 className={styles.specimenTitle}>{title}</h3>
        {note && <p className={styles.specimenNote}>{note}</p>}
      </div>
      <div className={column ? styles.stageColumn : styles.stage}>{children}</div>
    </div>
  )
}
