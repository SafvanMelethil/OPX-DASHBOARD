import { Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import './i18n'
import { getSession } from './lib/auth'
import WelcomePage from './pages/WelcomePage'
import LoginPage from './pages/LoginPage'
import DashboardLayout from './pages/DashboardLayout'
import EmployeesPage from './pages/EmployeesPage'
import PerformancePage from './pages/PerformancePage'
import AlertsPage from './pages/AlertsPage'
import VehiclesPage from './pages/VehiclesPage'

function RequireAuth({ children }: { children: JSX.Element }){
  const session = getSession()
  if (!session) return <Navigate to="/login" replace />
  return children
}

export default function App(){
  useEffect(() => {
    // cleanup any legacy session keys
    try {
      localStorage.removeItem('upc_session_v2')
      localStorage.removeItem('upc_session_v3')
      sessionStorage.removeItem('upc_session_v2')
      sessionStorage.removeItem('upc_session_v3')
    } catch {}
  }, [])

  return (
    <Suspense fallback={<div className="p-4 soft-muted">Loading...</div>}>
      <Routes>
        <Route path="/" element={<WelcomePage />} />
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/app"
          element={
            <RequireAuth>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<Navigate to="employees" replace />} />
          <Route path="employees" element={<EmployeesPage />} />
          <Route path="performance" element={<PerformancePage />} />
          <Route path="alerts" element={<AlertsPage />} />
          <Route path="vehicles" element={<VehiclesPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
