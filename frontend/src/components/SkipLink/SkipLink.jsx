import styles from './SkipLink.module.css'

export default function SkipLink({ targetId, children = 'Saltar al contenido principal' }) {
  return (
    <a className={styles.skipLink} href={`#${targetId}`}>
      {children}
    </a>
  )
}
