import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from '../../components'
import styles from './Pagination.module.css'

/* Anterior y siguiente de una página de Spring (number empieza en 0). Con una sola página no se pinta */
export default function Pagination({ page, onChange, label }) {
  if (page.totalPages <= 1) return null

  return (
    <nav aria-label={label} className={styles.pagination}>
      <IconButton label="Página anterior" size="sm" isDisabled={page.first} onPress={() => onChange(page.number - 1)}>
        <ChevronLeft />
      </IconButton>
      <span className={styles.status} aria-live="polite">
        Página {page.number + 1} de {page.totalPages}
      </span>
      <IconButton label="Página siguiente" size="sm" isDisabled={page.last} onPress={() => onChange(page.number + 1)}>
        <ChevronRight />
      </IconButton>
    </nav>
  )
}
