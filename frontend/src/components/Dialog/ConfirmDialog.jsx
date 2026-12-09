import { useState } from 'react'
import Button from '../Button'
import Dialog, { DialogFooter } from './Dialog.jsx'

/*
 * Pide confirmación antes de una acción. Con tone="danger" usa role="alertdialog"
 * y no se cierra al hacer clic fuera, para evitar confirmaciones accidentales.
 * Al abrir, el foco va al propio diálogo (se lee el título y el texto) y no a un botón,
 * así un Enter accidental no confirma nada. El primer Tab lleva a Volver.
 * Si onConfirm devuelve una promesa, el botón queda pendiente hasta que se resuelve;
 * si falla, el diálogo sigue abierto para que quien lo usa muestre el error.
 */
export default function ConfirmDialog({
  title,
  confirmLabel,
  cancelLabel = 'Volver',
  pendingLabel,
  tone = 'default',
  onConfirm,
  isOpen,
  onOpenChange,
  children,
}) {
  const [isPending, setIsPending] = useState(false)
  const isDanger = tone === 'danger'

  const confirm = async (close) => {
    setIsPending(true)
    try {
      await onConfirm?.()
      close()
    } catch {
      // el error lo comunica quien pasa onConfirm
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Dialog
      title={title}
      role={isDanger ? 'alertdialog' : 'dialog'}
      isDismissable={!isDanger}
      size="sm"
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      {({ close }) => (
        <>
          {children}
          <DialogFooter>
            <Button variant="secondary" onPress={close} isDisabled={isPending}>
              {cancelLabel}
            </Button>
            <Button
              variant={isDanger ? 'danger' : 'primary'}
              isPending={isPending}
              pendingLabel={pendingLabel}
              onPress={() => confirm(close)}
            >
              {confirmLabel}
            </Button>
          </DialogFooter>
        </>
      )}
    </Dialog>
  )
}
