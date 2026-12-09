import { useState } from 'react'
import { Avatar, Badge, Chip, ChipGroup, StatusBadge } from '../../components'
import { ORDER_STATUS_TONE, SETTLEMENT_STATUS_TONE } from '../../components/StatusBadge'
import { Section, Specimen } from '../Specimen'

const INITIAL_PEOPLE = [
  { id: 1, name: 'Lucía Martínez' },
  { id: 2, name: 'Andrés Pena' },
]

const INITIAL_FILTERS = [
  { id: 'open', name: 'Órdenes abiertas' },
  { id: 'btc', name: 'BTC' },
  { id: 'week', name: 'Últimos 7 días' },
]

function useRemovableList(initial) {
  const [items, setItems] = useState(initial)
  const remove = (keys) => setItems((current) => current.filter((item) => !keys.has(item.id)))
  return [items, remove]
}

export default function StatusSection() {
  const [people, removePeople] = useRemovableList(INITIAL_PEOPLE)
  const [filters, removeFilters] = useRemovableList(INITIAL_FILTERS)

  return (
    <Section id="estados" title="Estados">
      <Specimen title="StatusBadge: órdenes" note="FILLED se muestra como Confirmada.">
        {Object.keys(ORDER_STATUS_TONE).map((status) => (
          <StatusBadge key={status} type="order" status={status} />
        ))}
      </Specimen>

      <Specimen title="StatusBadge: liquidaciones">
        {Object.keys(SETTLEMENT_STATUS_TONE).map((status) => (
          <StatusBadge key={status} type="settlement" status={status} />
        ))}
      </Specimen>

      <Specimen title="StatusBadge: tamaños">
        <StatusBadge type="settlement" status="CONFIRMED" size="sm" />
        <StatusBadge type="settlement" status="CONFIRMED" size="md" />
        <StatusBadge type="settlement" status="CONFIRMED" size="lg" />
        <StatusBadge type="order" status="DESCONOCIDO" size="md" />
      </Specimen>

      <Specimen title="Badge">
        <Badge tone="success" indicator="dot">
          Mercado abierto
        </Badge>
        <Badge tone="info" indicator="spinner">
          Liquidando
        </Badge>
        <Badge tone="danger">Sin conexión</Badge>
        <Badge>Borrador</Badge>
      </Specimen>

      <Specimen title="Chip" note="Las flechas recorren los chips; Supr o Retroceso quitan el enfocado.">
        <ChipGroup label="Personas" items={people} onRemove={removePeople} renderEmptyState={() => 'Sin personas'}>
          {(person) => (
            <Chip textValue={person.name} startAdornment={<Avatar name={person.name} />}>
              {person.name}
            </Chip>
          )}
        </ChipGroup>
        <ChipGroup label="Filtros activos" items={filters} onRemove={removeFilters} renderEmptyState={() => 'Sin filtros'}>
          {(filter) => <Chip textValue={filter.name}>{filter.name}</Chip>}
        </ChipGroup>
      </Specimen>

      <Specimen title="Avatar">
        <Avatar name="Lucía Martínez" size="sm" decorative={false} />
        <Avatar name="Lucía Martínez" decorative={false} />
        <Avatar name="Lucía Martínez" size="lg" decorative={false} />
      </Specimen>
    </Section>
  )
}
