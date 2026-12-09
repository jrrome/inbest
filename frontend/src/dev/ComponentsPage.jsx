import { SkipLink } from '../components'
import ActionsSection from './sections/ActionsSection'
import FormsSection from './sections/FormsSection'
import OverlaysSection from './sections/OverlaysSection'
import SelectionSection from './sections/SelectionSection'
import StatusSection from './sections/StatusSection'
import styles from './ComponentsPage.module.css'

const SECTIONS = [
  { id: 'acciones', label: 'Acciones' },
  { id: 'formularios', label: 'Formularios' },
  { id: 'seleccion', label: 'Selección' },
  { id: 'estados', label: 'Estados' },
  { id: 'avisos', label: 'Overlays y avisos' },
]

/* Escaparate de la base de componentes. Solo existe con pnpm dev */
export default function ComponentsPage() {
  return (
    <>
      <title>Componentes · inbest</title>
      <SkipLink targetId="contenido" />
      <header className={styles.header}>
        <a href="/" className={styles.wordmark}>
          inbest
        </a>
        <nav aria-label="Secciones">
          <ul className={styles.nav}>
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className={styles.navLink}>
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main id="contenido" tabIndex={-1} className={styles.main}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>Solo en desarrollo</p>
          <h1 className={styles.title}>Componentes</h1>
          <p className={styles.lead}>
            Base de componentes de Jade ahumado sobre React Aria. Prueba cada uno con el teclado: Tab, flechas, Enter,
            Espacio y Escape.
          </p>
        </div>
        <ActionsSection />
        <FormsSection />
        <SelectionSection />
        <StatusSection />
        <OverlaysSection />
      </main>
    </>
  )
}
