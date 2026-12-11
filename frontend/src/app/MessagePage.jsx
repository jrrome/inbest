import styles from './MessagePage.module.css'

/* Pantalla que solo muestra un aviso: las secciones que aún no están hechas y las rutas que no existen */
export default function MessagePage({ title, children }) {
  return (
    <>
      <title>{`inbest · ${title}`}</title>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.panel}>{children}</div>
    </>
  )
}
