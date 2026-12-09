import { cx } from '../../lib/cx'
import styles from './Avatar.module.css'

function initials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
}

/* Decorativo por defecto, porque casi siempre va junto al nombre escrito */
export default function Avatar({ name, decorative = true, size = 'md', className }) {
  const a11yProps = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name }

  return (
    <span {...a11yProps} className={cx(styles.avatar, styles[size], className)}>
      {initials(name)}
    </span>
  )
}
