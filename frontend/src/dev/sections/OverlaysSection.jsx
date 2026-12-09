import { Button, ConfirmDialog, Dialog, DialogFooter, DialogTrigger, showToast } from '../../components'
import { Section, Specimen } from '../Specimen'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export default function OverlaysSection() {
  const cancelOrder = async () => {
    await wait(1200)
    showToast({ tone: 'success', title: 'Orden cancelada', description: 'Compra de 0,25 BTC a 58.240,12 €.' })
  }

  const failToCancel = async () => {
    await wait(1200)
    showToast({
      tone: 'error',
      title: 'No se pudo cancelar la orden',
      description: 'La orden ya se ha ejecutado por completo.',
    })
    throw new Error('ORDER_ALREADY_FILLED')
  }

  return (
    <Section id="avisos" title="Overlays y avisos">
      <Specimen
        title="ConfirmDialog"
        note="Destructivo: role=alertdialog, el foco empieza en el diálogo, el primer Tab va a Volver y no se cierra al hacer clic fuera."
      >
        <DialogTrigger>
          <Button variant="danger">Cancelar orden</Button>
          <ConfirmDialog
            title="¿Cancelar esta orden?"
            confirmLabel="Cancelar orden"
            pendingLabel="Cancelando orden"
            tone="danger"
            onConfirm={cancelOrder}
          >
            <p>
              La compra de 0,25 BTC a 58.240,12 € dejará de estar en el libro. Los fondos reservados volverán a tu
              saldo disponible.
            </p>
          </ConfirmDialog>
        </DialogTrigger>

        <DialogTrigger>
          <Button variant="secondary">Cancelar (con error)</Button>
          <ConfirmDialog
            title="¿Cancelar esta orden?"
            confirmLabel="Cancelar orden"
            tone="danger"
            onConfirm={failToCancel}
          >
            <p>Simula que el backend responde 409: el diálogo sigue abierto y aparece un aviso de error.</p>
          </ConfirmDialog>
        </DialogTrigger>
      </Specimen>

      <Specimen title="Dialog">
        <DialogTrigger>
          <Button variant="secondary">Ver comisiones</Button>
          <Dialog title="Comisiones">
            {({ close }) => (
              <>
                <p>
                  Cada orden que termina en una transferencia on-chain paga una comisión fija. Las recargas de ETH no
                  tienen coste.
                </p>
                <DialogFooter>
                  <Button onPress={close}>Entendido</Button>
                </DialogFooter>
              </>
            )}
          </Dialog>
        </DialogTrigger>
      </Specimen>

      <Specimen title="Toast" note="F6 lleva el foco a los avisos. Los errores no se cierran solos.">
        <Button
          variant="secondary"
          onPress={() => showToast({ tone: 'success', title: 'Liquidación confirmada', description: 'Bloque 18.402.117.' })}
        >
          Éxito
        </Button>
        <Button
          variant="secondary"
          onPress={() => showToast({ tone: 'info', title: 'Orden enviada', description: 'Esperando confirmación de la red.' })}
        >
          Información
        </Button>
        <Button
          variant="secondary"
          onPress={() =>
            showToast({ tone: 'error', title: 'Saldo insuficiente', description: 'Ingresa euros para completar la compra.' })
          }
        >
          Error
        </Button>
      </Specimen>
    </Section>
  )
}
