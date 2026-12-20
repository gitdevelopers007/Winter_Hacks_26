import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { FarmProvider } from './context/FarmContext'
import { LandingPage } from './pages/LandingPage'
import { DashboardPage } from './pages/DashboardPage'
import { MonitoringPage } from './pages/MonitoringPage'
import { ZonesPage } from './pages/ZonesPage'
import { AnalyticsPage } from './pages/AnalyticsPage'
import { EnvironmentPage } from './pages/EnvironmentPage'
import { AlertsPage } from './pages/AlertsPage'
import { DevicesPage } from './pages/DevicesPage'
import { ReportsPage } from './pages/ReportsPage'
import { SettingsPage } from './pages/SettingsPage'
import { WeatherPage } from './pages/WeatherPage'
import { MobilePreviewPage } from './pages/MobilePreviewPage'

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <FarmProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/monitoring" element={<MonitoringPage />} />
            <Route path="/zones" element={<ZonesPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/environment" element={<EnvironmentPage />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/devices" element={<DevicesPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/weather" element={<WeatherPage />} />
            <Route path="/mobile-preview" element={<MobilePreviewPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </FarmProvider>
    </MotionConfig>
  )
}

export default App
