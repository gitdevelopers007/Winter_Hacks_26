import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '../api'
import type { AlertItem, Farm } from '../types'

interface FarmContextValue {
  farm: Farm | null
  shedId: string
  setShedId: (next: string) => void
  alerts: AlertItem[]
  openAlertCount: number
  refreshAlerts: () => Promise<void>
}

const FarmContext = createContext<FarmContextValue | null>(null)

export function formatZoneLabel(zoneId: string): string {
  const map: Record<string, string> = {
    Z1: 'Zone A',
    Z2: 'Zone B',
    Z3: 'Zone C',
    Z4: 'Zone D',
    A: 'Zone A',
    B: 'Zone B',
    C: 'Zone C',
    D: 'Zone D',
    ALL: 'All Zones',
    SHED: 'All Zones',
  }
  return map[zoneId] ?? (zoneId.startsWith('Zone ') ? zoneId : `Zone ${zoneId}`)
}

export function formatShedLabel(shedId: string): string {
  if (shedId === 'SHED-1') return 'SHED-01'
  if (shedId === 'SHED-2') return 'SHED-02'
  return shedId
}

export function FarmProvider({ children }: { children: ReactNode }) {
  const [farm, setFarm] = useState<Farm | null>(null)
  const [shedId, setShedId] = useState('SHED-01')
  const [alerts, setAlerts] = useState<AlertItem[]>([])

  const refreshAlerts = useCallback(async () => {
    try {
      const list = await api.alerts()
      setAlerts(list)
    } catch {
      // keep previous state on transient network error
    }
  }, [])

  useEffect(() => {
    api.farms().then((f) => setFarm(f[0] ?? null)).catch(() => {})
    void refreshAlerts()
  }, [refreshAlerts])

  const openAlertCount = alerts.filter((a) => a.status === 'OPEN').length

  return (
    <FarmContext.Provider value={{ farm, shedId, setShedId, alerts, openAlertCount, refreshAlerts }}>
      {children}
    </FarmContext.Provider>
  )
}

export function useFarm(): FarmContextValue {
  const ctx = useContext(FarmContext)
  if (!ctx) {
    throw new Error('useFarm must be used inside <FarmProvider>')
  }
  return ctx
}
