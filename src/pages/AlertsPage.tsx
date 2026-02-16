import { useMemo, useState } from 'react'
import { Badge, Button, Card, Col, Form, Modal, Row, Table } from 'react-bootstrap'
import { v4 as uuid } from 'uuid'
import { getSession } from '../lib/auth'
import { getVehicles } from '../lib/storage'

type Note = { id: string; byUser: string; byName: string; at: string; text: string }

type CustomAlert = {
  id: string
  title: string
  description: string
  deadline?: string
  department: string // COSMETIC, MILK, MEDICINE, MANAYER, DIAPER, ALL...
  createdByUser: string
  createdByName: string
  createdAt: string
  images: string[] // data urls
  notes: Note[]
}

const KEY = 'upc_custom_alerts_v2'

function readAlerts(): CustomAlert[]{
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    return JSON.parse(raw)
  } catch { return [] }
}
function writeAlerts(items: CustomAlert[]){
  try { localStorage.setItem(KEY, JSON.stringify(items)) } catch {}
}

function daysUntil(dateStr: string){
  const d = new Date(dateStr + 'T00:00:00')
  const now = new Date()
  const ms = d.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  return Math.floor(ms / (1000*60*60*24))
}
function status(dateStr?: string){
  if (!dateStr) return { level: 'secondary' as const, label: '—', du: null as any }
  const du = daysUntil(dateStr)
  if (du < 0) return { level: 'danger' as const, label: 'EXPIRED', du }
  if (du <= 30) return { level: 'warning' as const, label: 'DUE SOON', du }
  return { level: 'success' as const, label: 'OK', du }
}

async function filesToDataUrls(files: FileList | null): Promise<string[]>{
  if (!files || files.length === 0) return []
  const arr = Array.from(files).slice(0, 6)
  const toDataUrl = (f: File) => new Promise<string>((res) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result))
    r.readAsDataURL(f)
  })
  return Promise.all(arr.map(toDataUrl))
}

function clampDate(d: Date){
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function hijriParts(date: Date){
  try{
    const fmt = new Intl.DateTimeFormat('en-US-u-ca-islamic-nu-latn', { year: 'numeric', month: '2-digit', day: '2-digit' })
    const parts = fmt.formatToParts(date)
    const get = (t: string) => parts.find(p => p.type === t)?.value || ''
    const y = Number(get('year'))
    const m = Number(get('month'))
    const da = Number(get('day'))
    return { y, m, d: da }
  } catch {
    return null
  }
}

function formatHijriAR(date: Date){
  try{
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(date)
  } catch { return '—' }
}
function formatHijriEN(date: Date){
  try{
    return new Intl.DateTimeFormat('en-US-u-ca-islamic', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(date)
  } catch { return '—' }
}
function formatGreg(date: Date, locale='en-US'){
  try{
    return new Intl.DateTimeFormat(locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(date)
  } catch { return date.toDateString() }
}

type DayEvent = { kind: 'holiday' | 'event'; title: string }

function getSaudiEventsForDay(date: Date): DayEvent[] {
  const events: DayEvent[] = []

  const y = date.getFullYear()
  const m = date.getMonth() + 1
  const d = date.getDate()

  // Fixed Saudi public holidays (Gregorian)
  if (m === 2 && d === 22) events.push({ kind: 'holiday', title: 'Founding Day (Saudi Arabia)' })
  if (m === 9 && d === 23) events.push({ kind: 'holiday', title: 'Saudi National Day' })

  // Hijri-based holidays (approx. via Intl islamic calendar)
  const hp = hijriParts(date)
  if (hp){
    // Eid al-Fitr: 1 Shawwal (Islamic month 10)
    if (hp.m === 10 && hp.d === 1) events.push({ kind: 'holiday', title: 'Eid al-Fitr (1 Shawwal)' })
    // Eid al-Adha: 10 Dhu al-Hijjah (Islamic month 12)
    if (hp.m === 12 && hp.d === 10) events.push({ kind: 'holiday', title: 'Eid al-Adha (10 Dhu al-Hijjah)' })
    // Islamic New Year: 1 Muharram (month 1)
    if (hp.m === 1 && hp.d === 1) events.push({ kind: 'event', title: 'Islamic New Year (1 Muharram)' })
  }

  return events
}

function CalendarCard(){
  const [cursor, setCursor] = useState(() => new Date())
  const [selected, setSelected] = useState(() => new Date())

  const monthStart = useMemo(() => new Date(cursor.getFullYear(), cursor.getMonth(), 1), [cursor])
  const monthEnd = useMemo(() => new Date(cursor.getFullYear(), cursor.getMonth()+1, 0), [cursor])

  const grid = useMemo(() => {
    const start = new Date(monthStart)
    const startDow = (start.getDay() + 6) % 7 // Monday=0
    start.setDate(start.getDate() - startDow)
    const end = new Date(monthEnd)
    const endDow = (end.getDay() + 6) % 7
    end.setDate(end.getDate() + (6-endDow))

    const days: Date[] = []
    for (let d = new Date(start); d <= end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate()+1)){
      days.push(d)
    }
    return days
  }, [monthStart, monthEnd])

  const monthTitleEN = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(monthStart)
  }, [monthStart])

  const monthTitleAR = useMemo(() => {
    return new Intl.DateTimeFormat('ar-SA', { month: 'long', year: 'numeric' }).format(monthStart)
  }, [monthStart])

  const selectedEvents = useMemo(() => getSaudiEventsForDay(selected), [selected])

  return (
    <Card className="glass2 border-0" style={{ borderRadius: 22, position: 'sticky', top: 16 }}>
      <Card.Body className="p-3 p-md-4">
        <div className="d-flex align-items-center justify-content-between gap-2">
          <div>
            <div className="smallcaps soft-muted">CALENDAR</div>
            <div style={{ fontWeight: 950, fontSize: 18 }}>{monthTitleEN}</div>
            <div className="soft-muted small">{monthTitleAR}</div>
          </div>
          <div className="d-flex gap-2">
            <Button variant="outline-secondary" size="sm" style={{ borderRadius: 12, fontWeight: 900 }} onClick={()=>setCursor(new Date(cursor.getFullYear(), cursor.getMonth()-1, 1))}>
              ‹
            </Button>
            <Button variant="outline-secondary" size="sm" style={{ borderRadius: 12, fontWeight: 900 }} onClick={()=>setCursor(new Date())}>
              Today
            </Button>
            <Button variant="outline-secondary" size="sm" style={{ borderRadius: 12, fontWeight: 900 }} onClick={()=>setCursor(new Date(cursor.getFullYear(), cursor.getMonth()+1, 1))}>
              ›
            </Button>
          </div>
        </div>

        <div className="mt-3">
          <div className="d-grid" style={{ gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
            {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => (
              <div key={d} className="soft-muted small text-center" style={{ fontWeight: 900 }}>{d}</div>
            ))}
            {grid.map((d, i) => {
              const inMonth = d.getMonth() === cursor.getMonth()
              const isSel = clampDate(d).getTime() === clampDate(selected).getTime()
              const ev = getSaudiEventsForDay(d)
              const hasHoliday = ev.some(e => e.kind === 'holiday')
              return (
                <button
                  key={i}
                  type="button"
                  className="btn p-0"
                  onClick={()=>setSelected(new Date(d))}
                  style={{
                    height: 38,
                    borderRadius: 12,
                    border: '1px solid rgba(148,163,184,.18)',
                    background: isSel ? 'rgba(59,130,246,.22)' : 'rgba(148,163,184,.06)',
                    opacity: inMonth ? 1 : .35,
                    position: 'relative',
                    fontWeight: 900
                  }}
                  title={formatGreg(d)}
                >
                  {d.getDate()}
                  {hasHoliday ? (
                    <span style={{
                      position: 'absolute',
                      bottom: 6,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: 8,
                      height: 8,
                      borderRadius: 999,
                      background: 'rgba(245,158,11,.95)'
                    }} />
                  ) : null}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-3">
          <div className="smallcaps soft-muted">Selected Day</div>
          <div style={{ fontWeight: 900 }}>{formatGreg(selected, 'en-US')}</div>
          <div className="soft-muted small">{formatGreg(selected, 'ar-SA')}</div>

          <div className="mt-2">
            <div className="smallcaps soft-muted">Hijri Date</div>
            <div style={{ fontWeight: 900 }}>{formatHijriEN(selected)}</div>
            <div className="soft-muted small">{formatHijriAR(selected)}</div>
          </div>

          <div className="mt-3">
            <div className="smallcaps soft-muted">Special Days (Saudi)</div>
            {selectedEvents.length ? (
              <div className="d-grid gap-2 mt-2">
                {selectedEvents.map((e, idx) => (
                  <div key={idx} className="p-2 glass" style={{ borderRadius: 14 }}>
                    <Badge bg={e.kind === 'holiday' ? 'warning' : 'secondary'}>{e.kind === 'holiday' ? 'Holiday' : 'Event'}</Badge>
                    <div style={{ fontWeight: 900 }} className="mt-1">{e.title}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="soft-muted small mt-2">No special day on this date.</div>
            )}
          </div>
        </div>
      </Card.Body>
    </Card>
  )
}

export default function AlertsPage(){
  const session = getSession()
  const meUser = session?.username || ''
  const meName = session?.displayName || 'Supervisor'

  const vehicles = useMemo(() => getVehicles(), [])
  const vehicleAlerts = useMemo(() => {
  const keys = [
    { key: 'fahssDate', label: 'Fahss' },
    { key: 'tyreChangeDate', label: 'Tyre Change' },
    { key: 'serviceDueDate', label: 'Service Due' }
  ] as const

  const flat = vehicles.flatMap(v => {
    return keys.map(k => {
      const value = (v as any)[k.key] as string | undefined
      const st = status(value)
      return {
        plate: v.plateNo,
        category: v.category,
        item: k.label,
        date: value || '',
        status: st,
      }
    })
  })

  // only due soon or expired
  const relevant = flat.filter(r => (r.status.du !== null && r.status.du <= 30) || r.status.level === 'danger')

  // group by plate
  const byPlate = new Map<string, { plate: string; category: string; items: typeof relevant }>()
  for (const r of relevant){
    const ex = byPlate.get(r.plate)
    if (!ex) byPlate.set(r.plate, { plate: r.plate, category: r.category, items: [r] as any })
    else (ex.items as any).push(r)
  }

  const grouped = Array.from(byPlate.values()).map(g => {
    const sorted = (g.items as any).slice().sort((a:any,b:any) => (a.status.du ?? 9999) - (b.status.du ?? 9999))
    const worst = sorted[0]
    const expiredCount = sorted.filter((x:any)=>x.status.level==='danger').length
    const dueSoonCount = sorted.filter((x:any)=>x.status.level==='warning').length
    return {
      plate: g.plate,
      category: g.category,
      worst,
      items: sorted,
      summary: expiredCount ? `${expiredCount} expired` : `${dueSoonCount} due soon`,
    }
  }).sort((a,b) => (a.worst.status.du ?? 9999) - (b.worst.status.du ?? 9999))

  return grouped
}, [vehicles])

  // migrate v1 -> v2 if needed
  const [custom, setCustom] = useState<CustomAlert[]>(() => {
    const raw = readAlerts()
    // If someone has v1 stored at old key, bring it in once.
    try{
      const legacy = localStorage.getItem('upc_custom_alerts_v1')
      if (legacy && raw.length === 0){
        const v1 = JSON.parse(legacy) as any[]
        const mapped: CustomAlert[] = v1.map(a => ({
          id: a.id,
          title: a.title,
          description: a.description,
          deadline: a.deadline,
          department: a.department || 'ALL',
          createdByUser: (a.createdByUser || a.createdBy || '').toString(),
          createdByName: (a.createdByName || a.createdBy || 'Supervisor').toString(),
          createdAt: a.createdAt || new Date().toISOString(),
          images: Array.isArray(a.images) ? a.images : (Array.isArray(a.photos) ? a.photos : []),
          notes: Array.isArray(a.notes) ? a.notes.map((n: any) => ({
            id: n.id || uuid(),
            byUser: (n.byUser || n.by || '').toString(),
            byName: (n.byName || n.by || 'Supervisor').toString(),
            at: n.at || new Date().toISOString(),
            text: n.text || ''
          })) : []
        }))
        writeAlerts(mapped)
        return mapped
      }
    } catch {}
    return raw
  })

  const [deptFilter, setDeptFilter] = useState('ALL')
// normalize older alerts so owner delete works (store stable username)
useState(() => {
  try{
    const fixed = readAlerts().map(a => ({
      ...a,
      createdByUser: a.createdByUser || a.createdByName || '',
    }))
    writeAlerts(fixed)
  } catch {}
  return null
})

  // Create modal
  const [showCreate, setShowCreate] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [deadline, setDeadline] = useState('')
  const [department, setDepartment] = useState('ALL')
  const [images, setImages] = useState<string[]>([])

  // Image viewer
  const [showImg, setShowImg] = useState(false)
  const [imgSrc, setImgSrc] = useState<string | null>(null)
  const [showVehicleModal, setShowVehicleModal] = useState(false)
  const [vehicleModal, setVehicleModal] = useState<any>(null)

  // Note editing
  const [editNote, setEditNote] = useState<{ alertId: string; noteId: string; text: string } | null>(null)

  const filteredCustom = useMemo(() => {
    return custom
      .filter(a => deptFilter === 'ALL' ? true : a.department === deptFilter)
      .sort((a,b) => (b.createdAt.localeCompare(a.createdAt)))
  }, [custom, deptFilter])

  function save(next: CustomAlert[]){
    setCustom(next)
    writeAlerts(next)
  }

  function createAlert(){
    const a: CustomAlert = {
      id: uuid(),
      title: title.trim() || 'Alert',
      description: description.trim(),
      deadline: deadline || undefined,
      department,
      createdByUser: meUser, // fallback if username missing
      createdByName: meName,
      createdAt: new Date().toISOString(),
      images,
      notes: []
    }
    save([a, ...custom])
    setShowCreate(false)
    setTitle('')
    setDescription('')
    setDeadline('')
    setDepartment('ALL')
    setImages([])
  }

  function canDeleteAlert(a: CustomAlert){
    // Allow delete only for the supervisor who created the alert
    return a.createdByUser === meUser || a.createdByName === meName
  }

  function removeAlert(alertId: string){
    const next = custom.filter(a => a.id !== alertId)
    save(next)
  }

  function addNote(alertId: string, text: string){
    const noteText = text.trim()
    if (!noteText) return
    const next = custom.map(a => {
      if (a.id !== alertId) return a
      const note: Note = { id: uuid(), byUser: meUser || meName, byName: meName, at: new Date().toISOString(), text: noteText }
      return { ...a, notes: [note, ...a.notes] }
    })
    save(next)
  }

  function deleteNote(alertId: string, noteId: string){
    const next = custom.map(a => {
      if (a.id !== alertId) return a
      return { ...a, notes: a.notes.filter(n => n.id !== noteId) }
    })
    save(next)
  }

  function updateNote(alertId: string, noteId: string, newText: string){
    const next = custom.map(a => {
      if (a.id !== alertId) return a
      return {
        ...a,
        notes: a.notes.map(n => n.id === noteId ? { ...n, text: newText } : n)
      }
    })
    save(next)
  }

  function canEditNote(n: Note){
    const me = (meUser || meName)
    return n.byUser === me || n.byName === meName
  }

  return (
    <Row className="g-3">
      <Col xl={8}>
        <div className="d-grid gap-3">
          <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
            <Card.Body className="p-3 p-md-4">
              <div className="d-flex flex-wrap align-items-end justify-content-between gap-2">
                <div>
                  <div className="smallcaps soft-muted">ALERTS</div>
                  <div style={{ fontWeight: 950, fontSize: 22 }}>Vehicle Due Dates</div>
                  <div className="soft-muted small">Yellow = due within 30 days, Red = expired.</div>
                </div>
              </div>

              <div className="table-responsive mt-3">
                <Table hover className="align-middle">
                  <thead>
                    <tr>
                      <th>Plate</th>
                      <th>Category</th>
                      <th>Item</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Days</th>
                    </tr>
                  </thead>
                  <tbody>
                      {vehicleAlerts.map((g: any, idx: number) => (
    <tr key={idx} style={{ cursor: 'pointer' }} onClick={() => { setVehicleModal(g); setShowVehicleModal(true) }}>
      <td style={{ fontWeight: 900 }}>{g.plate}</td>
      <td><Badge bg="secondary">{g.category}</Badge></td>
      <td>
        <span style={{ fontWeight: 900 }}>{g.summary}</span>
        <div className="soft-muted small">Click to view details</div>
      </td>
      <td>{g.worst?.date || '—'}</td>
      <td><Badge bg={g.worst?.status?.level || 'secondary'}>{g.worst?.status?.label || '—'}</Badge></td>
      <td style={{ fontWeight: 900 }}>{g.worst?.status?.du ?? '—'}</td>
    </tr>
  ))}
  {vehicleAlerts.length === 0 && (
    <tr><td colSpan={6} className="text-center soft-muted py-4">No due/expired items right now.</td></tr>
  )}
</tbody>
                </Table>
              </div>
            </Card.Body>
          </Card>

          <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
            <Card.Body className="p-3 p-md-4">
              <div className="d-flex flex-wrap align-items-end justify-content-between gap-2">
                <div>
                  <div className="smallcaps soft-muted">SUPERVISOR ALERTS</div>
                  <div style={{ fontWeight: 950, fontSize: 22 }}>Shared Notes & Deadlines</div>
                  <div className="soft-muted small">Visible to all supervisors on this system.</div>
                </div>
                <div className="d-flex gap-2 flex-wrap">
                  <Form.Select value={deptFilter} onChange={(e)=>setDeptFilter(e.target.value)} style={{ width: 220, borderRadius: 14 }}>
                    {['ALL','COSMETIC','MILK','MEDICINE','MANAYER','DIAPER','EXPIRY','IT','WAREHOUSE'].map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </Form.Select>
                  <Button style={{ borderRadius: 14, fontWeight: 900 }} onClick={()=>setShowCreate(true)}>+ New Alert</Button>
                </div>
              </div>

              <div className="mt-3 d-grid gap-3">
                {filteredCustom.map(a => (
                  <Card key={a.id} className="glass border-0" style={{ borderRadius: 18 }}>
                    <Card.Body>
                      <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
                        <div>
                          <div style={{ fontWeight: 950, fontSize: 18 }}>{a.title}</div>
                          <div className="soft-muted small">By {a.createdByName} • {new Date(a.createdAt).toLocaleString()}</div>
                          <div className="mt-2">{a.description || <span className="soft-muted">No description.</span>}</div>
                          <div className="d-flex gap-2 flex-wrap mt-2">
                            <Badge bg="secondary">{a.department}</Badge>
                            {a.deadline ? (
                              <Badge bg={status(a.deadline).level}>
                                Deadline: {a.deadline} ({status(a.deadline).label})
                              </Badge>
                            ) : null}
                          </div>
                        </div>

                        <div className="d-flex gap-2">
                          {canDeleteAlert(a) ? (
                            <Button variant="outline-danger" size="sm" style={{ borderRadius: 12, fontWeight: 900 }} onClick={()=>removeAlert(a.id)}>🗑️</Button>
                          ) : (
                            <Badge bg="secondary" className="align-self-start">Owner Only</Badge>
                          )}
                        </div>
                      </div>

                      {a.images?.length ? (
                        <div className="d-flex flex-wrap gap-2 mt-3">
                          {a.images.map((src, i) => (
                            <button
                              key={i}
                              type="button"
                              className="btn p-0"
                              style={{ borderRadius: 14, overflow: 'hidden' }}
                              onClick={() => { setImgSrc(src); setShowImg(true) }}
                            >
                              <img src={src} style={{ width: 150, height: 110, objectFit: 'cover' }} />
                            </button>
                          ))}
                        </div>
                      ) : null}

                      <div className="mt-3">
                        <div className="soft-muted small" style={{ fontWeight: 900 }}>Notes</div>
                        <NoteBox onAdd={(text)=>addNote(a.id, text)} />
                        <div className="mt-2 d-grid gap-2">
                          {a.notes.map(n => (
                            <div key={n.id} className="p-2 glass" style={{ borderRadius: 14 }}>
                              <div className="d-flex justify-content-between gap-2">
                                <div className="soft-muted small">{n.byName} • {new Date(n.at).toLocaleString()}</div>
                                {canEditNote(n) ? (
                                  <div className="d-flex gap-2">
                                    <Button
                                      size="sm"
                                      variant="outline-secondary"
                                      style={{ borderRadius: 12, fontWeight: 900 }}
                                      onClick={()=>setEditNote({ alertId: a.id, noteId: n.id, text: n.text })}
                                    >
                                      ✏️
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline-danger"
                                      style={{ borderRadius: 12, fontWeight: 900 }}
                                      onClick={()=>deleteNote(a.id, n.id)}
                                    >
                                      🗑️
                                    </Button>
                                  </div>
                                ) : null}
                              </div>
                              <div style={{ fontWeight: 800 }}>{n.text}</div>
                            </div>
                          ))}
                          {a.notes.length === 0 ? <div className="soft-muted small">No notes yet.</div> : null}
                        </div>
                      </div>
                    </Card.Body>
                  </Card>
                ))}
                {filteredCustom.length === 0 ? <div className="soft-muted text-center py-4">No supervisor alerts.</div> : null}
              </div>
            </Card.Body>
          </Card>
        </div>
      </Col>

      <Col xl={4}>
        <CalendarCard />
      </Col>

      <Modal show={showCreate} onHide={()=>setShowCreate(false)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title style={{ fontWeight: 950 }}>Create Supervisor Alert</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Label>Title</Form.Label>
              <Form.Control value={title} onChange={(e)=>setTitle(e.target.value)} />
            </Col>
            <Col md={6}>
              <Form.Label>Department</Form.Label>
              <Form.Select value={department} onChange={(e)=>setDepartment(e.target.value)}>
                {['ALL','COSMETIC','MILK','MEDICINE','MANAYER','DIAPER','EXPIRY','IT','WAREHOUSE'].map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </Form.Select>
            </Col>
            <Col md={6}>
              <Form.Label>Deadline (optional)</Form.Label>
              <Form.Control type="date" value={deadline} onChange={(e)=>setDeadline(e.target.value)} />
            </Col>
            <Col xs={12}>
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={3} value={description} onChange={(e)=>setDescription(e.target.value)} />
            </Col>
            <Col xs={12}>
              <Form.Label>Attach Images (optional)</Form.Label>
              <Form.Control type="file" accept="image/*" multiple onChange={async (e)=>setImages(await filesToDataUrls(e.target.files))} />
              {images.length ? (
                <div className="d-flex flex-wrap gap-2 mt-2">
                  {images.map((src, i) => <img key={i} src={src} style={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 12 }} />)}
                </div>
              ) : null}
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" style={{ borderRadius: 14 }} onClick={()=>setShowCreate(false)}>Cancel</Button>
          <Button style={{ borderRadius: 14, fontWeight: 950 }} onClick={createAlert}>Create</Button>
        </Modal.Footer>
      </Modal>

      <Modal show={showVehicleModal} onHide={()=>setShowVehicleModal(false)} centered size="lg">
  <Modal.Header closeButton>
    <Modal.Title style={{ fontWeight: 950 }}>Vehicle Due Details</Modal.Title>
  </Modal.Header>
  <Modal.Body>
    {vehicleModal ? (
      <>
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
          <div>
            <div style={{ fontWeight: 950, fontSize: 18 }}>{vehicleModal.plate}</div>
            <div className="soft-muted small">Category: {vehicleModal.category}</div>
          </div>
          <Badge bg={vehicleModal.worst?.status?.level || 'secondary'}>
            {vehicleModal.worst?.status?.label || '—'}
          </Badge>
        </div>

        <div className="table-responsive mt-3">
          <Table hover className="align-middle">
            <thead>
              <tr>
                <th>Item</th>
                <th>Date</th>
                <th>Status</th>
                <th>Days</th>
              </tr>
            </thead>
            <tbody>
              {vehicleModal.items.map((r: any, i: number) => (
                <tr key={i}>
                  <td style={{ fontWeight: 900 }}>{r.item}</td>
                  <td>{r.date || '—'}</td>
                  <td><Badge bg={r.status.level}>{r.status.label}</Badge></td>
                  <td style={{ fontWeight: 900 }}>{r.status.du ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      </>
    ) : null}
  </Modal.Body>
  <Modal.Footer>
    <Button variant="outline-secondary" style={{ borderRadius: 14 }} onClick={()=>setShowVehicleModal(false)}>Close</Button>
  </Modal.Footer>
</Modal>

<Modal show={showImg} onHide={()=>setShowImg(false)} size="xl" centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontWeight: 950 }}>Image</Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center">
          {imgSrc ? <img src={imgSrc} style={{ maxWidth: '100%', maxHeight: '70vh', borderRadius: 18 }} /> : null}
        </Modal.Body>
      </Modal>

      <Modal show={!!editNote} onHide={()=>setEditNote(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontWeight: 950 }}>Edit Note</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Control
            as="textarea"
            rows={3}
            value={editNote?.text || ''}
            onChange={(e)=>setEditNote(v => v ? { ...v, text: e.target.value } : v)}
          />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" style={{ borderRadius: 14 }} onClick={()=>setEditNote(null)}>Cancel</Button>
          <Button
            style={{ borderRadius: 14, fontWeight: 950 }}
            onClick={() => {
              if (!editNote) return
              updateNote(editNote.alertId, editNote.noteId, (editNote.text || '').trim())
              setEditNote(null)
            }}
          >
            Save
          </Button>
        </Modal.Footer>
      </Modal>
    </Row>
  )
}

function NoteBox({ onAdd }: { onAdd: (text: string) => void }){
  const [text, setText] = useState('')
  return (
    <div className="d-flex gap-2 mt-2">
      <Form.Control
        value={text}
        onChange={(e)=>setText(e.target.value)}
        placeholder="Add a note for other supervisors…"
      />
      <Button
        type="button"
        style={{ borderRadius: 14, fontWeight: 900 }}
        onClick={() => { onAdd(text); setText('') }}
      >
        Add
      </Button>
    </div>
  )
}
