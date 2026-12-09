import { X } from 'lucide-react'
import { Dialog as AriaDialog, Heading, Modal, ModalOverlay } from 'react-aria-components'
import { cx } from '../../lib/cx'
import IconButton from '../IconButton'
import styles from './Dialog.module.css'

/*
 * Diálogo modal. Se usa dentro de un DialogTrigger o controlado con isOpen y onOpenChange.
 * El foco queda atrapado dentro, Escape lo cierra y al cerrar vuelve al elemento que lo abrió.
 * children puede ser una función que recibe { close }.
 */
export default function Dialog({
  title,
  role = 'dialog',
  isDismissable = true,
  size = 'md',
  isOpen,
  onOpenChange,
  className,
  children,
}) {
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable={isDismissable}
      className={styles.overlay}
    >
      <Modal className={cx(styles.modal, styles[size], className)}>
        <AriaDialog role={role} className={styles.dialog}>
          {({ close }) => (
            <>
              <header className={styles.header}>
                <Heading slot="title" className={styles.title}>
                  {title}
                </Heading>
                {isDismissable && (
                  <IconButton slot="close" label="Cerrar" variant="ghost" size="sm" showTooltip={false}>
                    <X />
                  </IconButton>
                )}
              </header>
              <div className={styles.body}>{typeof children === 'function' ? children({ close }) : children}</div>
            </>
          )}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  )
}

export function DialogFooter({ children }) {
  return <div className={styles.footer}>{children}</div>
}
