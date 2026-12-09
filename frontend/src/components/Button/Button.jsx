import { Button as AriaButton, composeRenderProps } from 'react-aria-components'
import { cx } from '../../lib/cx'
import Spinner from '../Spinner'
import styles from './Button.module.css'

/*
 * variant: primary | secondary | ghost | dashed | danger
 * size: sm | md | lg
 * Mientras isPending es true el botón sigue siendo enfocable pero no se puede pulsar,
 * y el spinner anuncia pendingLabel a los lectores de pantalla.
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  pendingLabel = 'Procesando',
  className,
  children,
  ...props
}) {
  return (
    <AriaButton
      {...props}
      className={cx(styles.button, styles[variant], styles[size], fullWidth && styles.fullWidth, className)}
    >
      {composeRenderProps(children, (content, { isPending }) => (
        <>
          {isPending && <Spinner label={pendingLabel} size="sm" />}
          {content}
        </>
      ))}
    </AriaButton>
  )
}
