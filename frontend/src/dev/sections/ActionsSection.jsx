import { ArrowRight, CloudUpload, KeyRound, PanelLeft, Plus, Search, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Button, IconButton, Spinner } from '../../components'
import { Section, Specimen } from '../Specimen'

export default function ActionsSection() {
  const [isSaving, setIsSaving] = useState(false)

  const simulateSave = () => {
    setIsSaving(true)
    setTimeout(() => setIsSaving(false), 2000)
  }

  return (
    <Section id="acciones" title="Acciones">
      <Specimen title="Button: variantes">
        <Button>
          Continuar <ArrowRight />
        </Button>
        <Button variant="secondary">
          <KeyRound /> Usar passkey
        </Button>
        <Button variant="secondary">
          <Wallet /> Conectar wallet
        </Button>
        <Button variant="ghost">Ver detalles</Button>
        <Button variant="dashed">
          <CloudUpload /> Importar CSV
        </Button>
        <Button variant="danger">Cancelar orden</Button>
      </Specimen>

      <Specimen title="Button: tamaños">
        <Button size="sm">Comprar</Button>
        <Button size="md">Comprar</Button>
        <Button size="lg">Comprar</Button>
      </Specimen>

      <Specimen title="Button: estados" note="Pendiente sigue siendo enfocable y anuncia «Guardando» a los lectores de pantalla.">
        <Button isPending={isSaving} pendingLabel="Guardando" onPress={simulateSave}>
          {isSaving ? 'Guardando…' : 'Guardar'}
        </Button>
        <Button isDisabled>Desactivado</Button>
        <Button variant="secondary" isDisabled>
          Desactivado
        </Button>
      </Specimen>

      <Specimen title="IconButton" note="El nombre accesible es obligatorio y aparece como tooltip.">
        <IconButton label="Mostrar panel lateral" size="lg">
          <PanelLeft />
        </IconButton>
        <IconButton label="Buscar">
          <Search />
        </IconButton>
        <IconButton label="Añadir activo" variant="primary">
          <Plus />
        </IconButton>
        <IconButton label="Añadir activo" variant="raised">
          <Plus />
        </IconButton>
        <IconButton label="Añadir activo" variant="ghost" size="sm">
          <Plus />
        </IconButton>
      </Specimen>

      <Specimen title="Spinner">
        <Spinner label="Cargando cartera" size="sm" />
        <Spinner label="Cargando cartera" />
        <Spinner label="Cargando cartera" size="lg" />
      </Specimen>
    </Section>
  )
}
