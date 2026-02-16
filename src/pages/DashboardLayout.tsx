import { useMemo, useState, useEffect } from 'react'
import { Button, Container, NavLink as BsNavLink, Navbar, Offcanvas, Badge } from 'react-bootstrap'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { getSession, logout } from '../lib/auth'
import i18n from '../i18n'
import { getVehicles } from '../lib/storage'

function LinkItem(props: { to: string; label: string; icon: string; badge?: string }){
  return (
    <NavLink to={props.to} className={({isActive}) => 'sidebar-link ' + (isActive ? 'sidebar-link-active' : '')}>
      <span style={{ width: 26, display: 'inline-block' }}>{props.icon}</span>
      <span>{props.label}</span>
      {props.badge ? <Badge bg="danger" pill className="ms-auto">{props.badge}</Badge> : null}
    </NavLink>
  )
}

function ExternalItem(props: { href: string; label: string; icon: string }){
  return (
    <a
      href={props.href}
      target="_blank"
      rel="noreferrer"
      className="sidebar-link"
      style={{ cursor: 'pointer' }}
    >
      <span style={{ width: 26, display: 'inline-block' }}>{props.icon}</span>
      <span>{props.label}</span>
      <span className="ms-auto soft-muted">↗</span>
    </a>
  )
}

function daysUntil(dateStr: string | undefined){
  if (!dateStr) return null
  const d = new Date(dateStr + 'T00:00:00')
  const now = new Date()
  const ms = d.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  return Math.floor(ms / (1000*60*60*24))
}

export default function DashboardLayout(){
  const { t } = useTranslation()
  const nav = useNavigate()
  const [show, setShow] = useState(false)

  const session = getSession()

  const vehicleDueCount = useMemo(() => {
    const vehicles = getVehicles()
    const keys: Array<keyof any> = ['fahssDate','tyreChangeDate','serviceDueDate']
    const dueSoon = vehicles.flatMap(v => keys.map(k => ({ d: daysUntil((v as any)[k]), v })))
      .filter(x => x.d !== null && x.d <= 30)
    return dueSoon.length
  }, [])

  // Theme (Bootstrap 5.3 uses data-bs-theme)
  const [dark, setDark] = useState(() => {
    try { return localStorage.getItem('upc_theme') === 'dark' } catch { return false }
  })
  useEffect(() => {
    document.body.classList.add('app-bg')
    const theme = dark ? 'dark' : 'light'
    document.documentElement.setAttribute('data-bs-theme', theme)
    document.body.classList.toggle('theme-dark', dark)
    try { localStorage.setItem('upc_theme', theme) } catch {}
  }, [dark])

  // Language
  const [lang, setLang] = useState(() => (i18n.language || 'en'))
  useEffect(() => { i18n.changeLanguage(lang) }, [lang])

  const brand = session ? `Supervisor: ${(session as any).displayName}` : 'Supervisor'

  const sidebar = (
    <div className="p-3">
      <div className="mb-3">
        <div className="smallcaps soft-muted">UPC</div>
        <div style={{ fontWeight: 950, fontSize: 18 }}>Fleet & Process Manager</div>
        <div className="soft-muted small">{brand}</div>
      </div>

      <div className="d-grid gap-2">
        <LinkItem to="/app/employees" label={t('employees')} icon="👥" />
        <LinkItem to="/app/performance" label={t('performance')} icon="📈" />
        <ExternalItem href="https://leave-form-application-1.onrender.com/" label="Apply for Holiday" icon="🧾" />
        <LinkItem to="/app/alerts" label="Alerts" icon="🔔" badge={vehicleDueCount ? String(vehicleDueCount) : undefined} />
        <LinkItem to="/app/vehicles" label={t('vehicles')} icon="🚚" />
      </div>

      <div className="mt-3 d-flex gap-2">
        <Button
          variant="outline-secondary"
          style={{ borderRadius: 14, fontWeight: 900 }}
          onClick={() => setDark(v => !v)}
          title="Toggle theme"
        >
          🌓
        </Button>

        <Button
          variant="outline-secondary"
          style={{ borderRadius: 14, fontWeight: 900 }}
          onClick={() => setLang(v => (v === 'en' ? 'ar' : 'en'))}
          title="Toggle language"
        >
          🌐
        </Button>

        <Button
          variant="outline-danger"
          className="ms-auto"
          style={{ borderRadius: 14, fontWeight: 900 }}
          onClick={() => {
            logout()
            nav('/login', { replace: true })
          }}
          title="Logout"
        >
          ⎋
        </Button>
      </div>
    </div>
  )

  return (
    <>
      <Navbar className="glass2 border-0" style={{ borderRadius: 0 }}>
        <Container fluid>
          <Button
            className="d-lg-none"
            variant="outline-secondary"
            style={{ borderRadius: 14, fontWeight: 900 }}
            onClick={() => setShow(true)}
          >
            ☰
          </Button>
          <Navbar.Brand className="ms-2" style={{ fontWeight: 950 }}>UPC Fleet & Process Manager</Navbar.Brand>
        </Container>
      </Navbar>

      <div className="d-flex">
        <div className="d-none d-lg-block" style={{ width: 320, minHeight: 'calc(100vh - 56px)' }}>
          <div className="sidebar">{sidebar}</div>
        </div>

        <div className="flex-grow-1 p-3 p-md-4">
          <Outlet />
        </div>
      </div>

      <Offcanvas show={show} onHide={()=>setShow(false)} placement="start" className="glass2">
        <Offcanvas.Header closeButton>
          <Offcanvas.Title style={{ fontWeight: 950 }}>Menu</Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body>
          {sidebar}
        </Offcanvas.Body>
      </Offcanvas>
    </>
  )
}
