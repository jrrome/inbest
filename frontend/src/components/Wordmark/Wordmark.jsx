import { cx } from '../../lib/cx'
import styles from './Wordmark.module.css'

export default function Wordmark({ className }) {
  return <span className={cx(styles.wordmark, className)}>inbest</span>
}
