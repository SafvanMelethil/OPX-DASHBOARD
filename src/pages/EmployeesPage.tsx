import { useEffect, useMemo, useState } from 'react'
import { Button, Card, Col, Form, InputGroup, Modal, Row, Table, Badge } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { v4 as uuid } from 'uuid'
import { Employee, PerformanceEntry } from '../lib/types'
import { getEmployees, setEmployees, getPerformance, setPerformance } from '../lib/storage'
import { currentMonthKey, normalizeMonthKey } from '../lib/dateKey'
import { getSession } from '../lib/auth'

function clamp10(v: number){ return Math.max(0, Math.min(10, v)) }

export default function EmployeesPage(){
  const { t } = useTranslation()
  const session = getSession()
  const isSupervisor = session?.role === 'SUPERVISOR'

  const [q, setQ] = useState('')
  const [deptFilter, setDeptFilter] = useState('ALL')
  const [companyFilter, setCompanyFilter] = useState('ALL')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // ✅ Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const perPage = 10

  useEffect(() => {
    const pick = localStorage.getItem('upc_selected_employee')
    if (pick){
      localStorage.removeItem('upc_selected_employee')
      setSelectedId(pick)
    }
  }, [])

  const [showAdd, setShowAdd] = useState(false)
  const [draft, setDraft] = useState<Partial<Employee>>({})

  const [showEdit, setShowEdit] = useState(false)
  const [editDraft, setEditDraft] = useState<Partial<Employee>>({})

  const [showPerf, setShowPerf] = useState(false)
  const [monthKey, setMonthKey] = useState<string>(currentMonthKey())
  const [scores, setScores] = useState({ uniform: 0, workQuality: 0, attendance: 0, behavior: 0, overall: 0 })
  const [notes, setNotes] = useState('')

  const employees = useMemo(() => getEmployees(), [showAdd, showEdit, selectedId, q, showPerf])

  const departments = useMemo(() => {
    const s = new Set(employees.map(e => e.department).filter(Boolean))
    return ['ALL', ...Array.from(s).sort()]
  }, [employees])

  const companies = useMemo(() => {
    const s = new Set(employees.map(e => e.company).filter(Boolean))
    return ['ALL', ...Array.from(s).sort()]
  }, [employees])

  const performance = useMemo(() => getPerformance(), [showPerf, selectedId])

  const filtered = employees.filter(e => {
    const s = (e.name + ' ' + e.iqama + ' ' + e.designation + ' ' + e.department + ' ' + e.company).toLowerCase()
    const okQ = s.includes(q.toLowerCase())
    const okDept = (deptFilter === 'ALL') ? true : e.department === deptFilter
    const okCo = (companyFilter === 'ALL') ? true : e.company === companyFilter
    return okQ && okDept && okCo
  })

  // ✅ Reset page to 1 when filters/search change
  useEffect(() => {
    setCurrentPage(1)
  }, [q, deptFilter, companyFilter])

  const totalPages = Math.ceil(filtered.length / perPage)

  const paginated = filtered.slice(
    (currentPage - 1) * perPage,
    currentPage * perPage
  )

  const selected = employees.find(e => e.id === selectedId) || null

  const selectedPerf = useMemo(() => {
    if (!selected) return []
    return performance
      .filter(p => p.employeeId === selected.id && p.period === 'MONTHLY')
      .sort((a,b) => (a.dateKey < b.dateKey ? 1 : -1))
  }, [selected, performance])

  function perfLine(p: PerformanceEntry){
    const total = p.uniform + p.workQuality + p.attendance + p.behavior + p.overall
    return { total, pct: Math.round((total/50)*100) }
  }

  function openEditEmployee(e: Employee){
    setEditDraft({ ...e })
    setShowEdit(true)
  }

  return (
    <Row className="g-3">
      <Col lg={7} xl={8}>
        <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
          <Card.Body className="p-3 p-md-4">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div>
                <div className="smallcaps soft-muted">{t('employees')}</div>
                <div style={{ fontWeight: 950, fontSize: 20 }}>Employee Directory</div>
                <div className="soft-muted small">Click any employee to open full profile on the right.</div>
              </div>

              <div className="d-flex gap-2 flex-wrap">
                <Form.Select value={deptFilter} onChange={(e)=>setDeptFilter(e.target.value)} style={{ width: 190, borderRadius: 14 }}>
                  {departments.map(d => <option key={d} value={d}>{d}</option>)}
                </Form.Select>

                <Form.Select value={companyFilter} onChange={(e)=>setCompanyFilter(e.target.value)} style={{ width: 170, borderRadius: 14 }}>
                  {companies.map(c => <option key={c} value={c}>{c}</option>)}
                </Form.Select>

                <InputGroup style={{ minWidth: 260 }}>
                  <InputGroup.Text>🔎</InputGroup.Text>
                  <Form.Control value={q} onChange={(e)=>setQ(e.target.value)} placeholder={t('search')} />
                </InputGroup>

                {isSupervisor ? (
                  <Button onClick={()=>{ setDraft({}); setShowAdd(true)}} style={{ borderRadius: 14, fontWeight: 900 }}>
                    + {t('addEmployee')}
                  </Button>
                ) : null}
              </div>
            </div>

            <div className="table-responsive">
              <Table hover className="align-middle mb-0">
                <thead>
                  <tr>
                    <th style={{ width: 60 }}>#</th>
                    <th>{t('details')}</th>
                    <th>{t('department')}</th>
                    <th>{t('company')}</th>
                    {isSupervisor ? <th style={{ width: 90 }}>Edit</th> : null}
                  </tr>
                </thead>

                <tbody>
                  {paginated.map((e, idx) => (
                    <tr key={e.id}>
                      <td onClick={()=>setSelectedId(e.id)} style={{ cursor: 'pointer' }}>
                        {(currentPage - 1) * perPage + idx + 1}
                      </td>

                      <td onClick={()=>setSelectedId(e.id)} style={{ cursor: 'pointer' }}>
                        <div style={{ fontWeight: 900 }}>{e.name}</div>
                        <div className="soft-muted small">
                          {t('designation')}: {e.designation} • {t('iqama')}: {e.iqama}
                        </div>
                      </td>

                      <td onClick={()=>setSelectedId(e.id)} style={{ cursor: 'pointer' }}>
                        <Badge bg="secondary">{e.department}</Badge>
                      </td>

                      <td onClick={()=>setSelectedId(e.id)} style={{ cursor: 'pointer' }}>
                        <Badge bg="info">{e.company}</Badge>
                      </td>

                      {isSupervisor ? (
                        <td>
                          <Button
                            size="sm"
                            variant="outline-secondary"
                            style={{ borderRadius: 12, fontWeight: 900 }}
                            onClick={()=>openEditEmployee(e)}
                          >
                            ✏️
                          </Button>
                        </td>
                      ) : null}
                    </tr>
                  ))}

                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={isSupervisor ? 5 : 4} className="text-center soft-muted py-4">
                        No employees found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </Table>

              {/* ✅ Pagination Buttons */}
              {totalPages > 1 && (
  <div className="d-flex justify-content-center align-items-center mt-3 gap-2 flex-wrap">
    <Button
      size="sm"
      variant="outline-secondary"
      style={{ borderRadius: 10, fontWeight: 900 }}
      disabled={currentPage === 1}
      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
    >
      ‹
    </Button>

    {(() => {
      const windowSize = 5
      const windowStart = Math.floor((currentPage - 1) / windowSize) * windowSize + 1
      const windowEnd = Math.min(windowStart + windowSize - 1, totalPages)

      const pages = Array.from({ length: windowEnd - windowStart + 1 }, (_, i) => windowStart + i)

      return pages.map((p) => (
        <Button
          key={p}
          size="sm"
          variant={currentPage === p ? "primary" : "outline-secondary"}
          style={{ borderRadius: 10, minWidth: 36, fontWeight: 900 }}
          onClick={() => setCurrentPage(p)}
        >
          {p}
        </Button>
      ))
    })()}

    <Button
      size="sm"
      variant="outline-secondary"
      style={{ borderRadius: 10, fontWeight: 900 }}
      disabled={currentPage === totalPages}
      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
    >
      ›
    </Button>
  </div>
)}

            </div>
          </Card.Body>
        </Card>
      </Col>

      {/* ✅ RIGHT SIDE PROFILE stays same */}
      <Col lg={5} xl={4}>
        <Card className="glass2 border-0 h-100" style={{ borderRadius: 22, minHeight: 520 }}>
          <Card.Body className="p-3 p-md-4 d-flex flex-column">
            {!selected ? (
              <div className="text-center soft-muted py-5">
                <div style={{ fontSize: 48 }}>👤</div>
                <div>Select an employee to view the full profile.</div>
              </div>
            ) : (
              <>
                <div className="d-flex align-items-start justify-content-between gap-2">
                  <div>
                    <div className="smallcaps soft-muted">{t('details')}</div>
                    <div style={{ fontWeight: 950, fontSize: 22, lineHeight: 1.1 }}>{selected.name}</div>
                    <div className="soft-muted small mt-2">
                      <div><strong>{t('designation')}:</strong> {selected.designation}</div>
                      <div><strong>{t('department')}:</strong> {selected.department}</div>
                      <div><strong>{t('company')}:</strong> {selected.company}</div>
                      <div><strong>{t('iqama')}:</strong> {selected.iqama}</div>
                      {selected.area ? <div><strong>AREA:</strong> {selected.area}</div> : null}
                      {selected.nationality ? <div><strong>NATIONALITY:</strong> {selected.nationality}</div> : null}
                    </div>
                  </div>

                  {isSupervisor ? (
                    <div className="text-end d-grid gap-2">
                      <Button
                        variant="outline-secondary"
                        size="sm"
                        style={{ borderRadius: 12, fontWeight: 900 }}
                        onClick={() => openEditEmployee(selected)}
                      >
                        ✏️ Edit
                      </Button>
                      <Button
                        variant="outline-danger"
                        size="sm"
                        style={{ borderRadius: 12, fontWeight: 900 }}
                        onClick={() => {
                          const next = employees.filter(x => x.id !== selected.id)
                          setEmployees(next)
                          setSelectedId(null)
                        }}
                      >
                        {t('delete')}
                      </Button>
                    </div>
                  ) : null}
                </div>

                {isSupervisor ? (
                  <div className="mt-3 d-grid gap-2">
                    <Button
                      style={{ borderRadius: 14, fontWeight: 950 }}
                      onClick={() => {
                        setShowPerf(true)
                        setMonthKey(currentMonthKey())
                        setScores({ uniform: 0, workQuality: 0, attendance: 0, behavior: 0, overall: 0 })
                        setNotes('')
                      }}
                    >
                      ⭐ {t('addPerformance')} (Monthly)
                    </Button>
                  </div>
                ) : null}

                <Card className="mt-3 brand-gradient border-0" style={{ borderRadius: 18 }}>
                  <Card.Body>
                    <div className="smallcaps soft-muted">Monthly Snapshot</div>
                    <div style={{ fontWeight: 900, fontSize: 16 }}>Recent Monthly Scores</div>

                    <div className="mt-2" style={{ maxHeight: 220, overflow: 'auto' }}>
                      {selectedPerf.length === 0 ? (
                        <div className="soft-muted small">No monthly performance added yet.</div>
                      ) : (
                        selectedPerf.slice(0, 8).map(p => {
                          const m = perfLine(p)
                          return (
                            <div key={p.id} className="d-flex align-items-center justify-content-between py-2" style={{ borderBottom: '1px dashed rgba(148,163,184,.35)' }}>
                              <div>
                                <div style={{ fontWeight: 900 }}>{p.dateKey}</div>
                                <div className="soft-muted small">{m.total}/50 • {m.pct}%</div>
                              </div>
                              <Badge bg={m.pct >= 90 ? 'success' : m.pct >= 75 ? 'warning' : 'danger'}>{m.pct}%</Badge>
                            </div>
                          )
                        })
                      )}
                    </div>
                  </Card.Body>
                </Card>

                <div className="mt-auto pt-3 soft-muted small">
                  Monthly performance stored as <strong>YYYY-MM</strong> (example: 2026-01).
                </div>
              </>
            )}
          </Card.Body>
        </Card>
      </Col>

      {/* ✅ MODALS BELOW (Unchanged) */}
      {/* Add employee modal */}
      <Modal centered show={showAdd} onHide={()=>setShowAdd(false)}>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontWeight: 950 }}>{t('addEmployee')}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row className="g-3">
            <Col xs={12}><Form.Label>Name</Form.Label>
              <Form.Control value={draft.name || ''} onChange={(e)=>setDraft(d => ({...d, name: e.target.value}))} />
            </Col>
            <Col xs={12}><Form.Label>{t('designation')}</Form.Label>
              <Form.Control value={draft.designation || ''} onChange={(e)=>setDraft(d => ({...d, designation: e.target.value}))} />
            </Col>
            <Col xs={6}><Form.Label>{t('department')}</Form.Label>
              <Form.Control value={String(draft.department || '')} onChange={(e)=>setDraft(d => ({...d, department: e.target.value}))} />
            </Col>
            <Col xs={6}><Form.Label>{t('company')}</Form.Label>
              <Form.Control value={String(draft.company || '')} onChange={(e)=>setDraft(d => ({...d, company: e.target.value}))} />
            </Col>
            <Col xs={12}><Form.Label>{t('iqama')}</Form.Label>
              <Form.Control value={draft.iqama || ''} onChange={(e)=>setDraft(d => ({...d, iqama: e.target.value}))} />
            </Col>
            <Col xs={6}><Form.Label>AREA</Form.Label>
              <Form.Control value={draft.area || ''} onChange={(e)=>setDraft(d => ({...d, area: e.target.value}))} />
            </Col>
            <Col xs={6}><Form.Label>NATIONALITY</Form.Label>
              <Form.Control value={draft.nationality || ''} onChange={(e)=>setDraft(d => ({...d, nationality: e.target.value}))} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" style={{ borderRadius: 14 }} onClick={()=>setShowAdd(false)}>{t('cancel')}</Button>
          <Button style={{ borderRadius: 14, fontWeight: 950 }} onClick={() => {
            if (!draft.name || !draft.designation || !draft.department || !draft.iqama || !draft.company) return
            const next: Employee = {
              id: uuid(),
              name: String(draft.name),
              designation: String(draft.designation),
              department: String(draft.department),
              iqama: String(draft.iqama),
              company: String(draft.company),
              area: draft.area ? String(draft.area) : undefined,
              nationality: draft.nationality ? String(draft.nationality) : undefined,
              createdAt: new Date().toISOString(),
              profileImage: null
            }
            setEmployees([...employees, next])
            setShowAdd(false)
          }}>{t('save')}</Button>
        </Modal.Footer>
      </Modal>

      {/* Edit employee modal */}
      <Modal centered show={showEdit} onHide={()=>setShowEdit(false)}>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontWeight: 950 }}>Edit Employee</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row className="g-3">
            <Col xs={12}><Form.Label>Name</Form.Label>
              <Form.Control value={editDraft.name || ''} onChange={(e)=>setEditDraft(d => ({...d, name: e.target.value}))} />
            </Col>
            <Col xs={12}><Form.Label>{t('designation')}</Form.Label>
              <Form.Control value={editDraft.designation || ''} onChange={(e)=>setEditDraft(d => ({...d, designation: e.target.value}))} />
            </Col>
            <Col xs={6}><Form.Label>{t('department')}</Form.Label>
              <Form.Control value={String(editDraft.department || '')} onChange={(e)=>setEditDraft(d => ({...d, department: e.target.value}))} />
            </Col>
            <Col xs={6}><Form.Label>{t('company')}</Form.Label>
              <Form.Control value={String(editDraft.company || '')} onChange={(e)=>setEditDraft(d => ({...d, company: e.target.value}))} />
            </Col>
            <Col xs={12}><Form.Label>{t('iqama')}</Form.Label>
              <Form.Control value={editDraft.iqama || ''} onChange={(e)=>setEditDraft(d => ({...d, iqama: e.target.value}))} />
            </Col>
            <Col xs={6}><Form.Label>AREA</Form.Label>
              <Form.Control value={editDraft.area || ''} onChange={(e)=>setEditDraft(d => ({...d, area: e.target.value}))} />
            </Col>
            <Col xs={6}><Form.Label>NATIONALITY</Form.Label>
              <Form.Control value={editDraft.nationality || ''} onChange={(e)=>setEditDraft(d => ({...d, nationality: e.target.value}))} />
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" style={{ borderRadius: 14 }} onClick={()=>setShowEdit(false)}>{t('cancel')}</Button>
          <Button style={{ borderRadius: 14, fontWeight: 950 }} onClick={() => {
            if (!editDraft.id) return
            const updated = employees.map(e => e.id === editDraft.id ? ({...e, ...editDraft}) as Employee : e)
            setEmployees(updated)
            setShowEdit(false)
          }}>{t('save')}</Button>
        </Modal.Footer>
      </Modal>

      {/* Add performance modal (MONTHLY ONLY) */}
      <Modal centered show={showPerf} onHide={()=>setShowPerf(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title style={{ fontWeight: 950 }}>{t('addPerformance')} • Monthly</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {!selected ? null : (
            <>
              <Card className="border-0 brand-gradient" style={{ borderRadius: 18 }}>
                <Card.Body>
                  <div style={{ fontWeight: 900 }}>{selected.name}</div>
                  <div className="soft-muted small">{selected.designation} • {selected.department} • {selected.company} • {selected.iqama}</div>
                </Card.Body>
              </Card>

              <Row className="g-3 mt-1">
                <Col md={4}>
                  <Form.Label>Month</Form.Label>
                  <Form.Control type="month" value={monthKey} onChange={(e)=>setMonthKey(normalizeMonthKey(e.target.value))} />
                </Col>
                <Col md={8}>
                  <Form.Label>Notes (optional)</Form.Label>
                  <Form.Control value={notes} onChange={(e)=>setNotes(e.target.value)} placeholder="Supervisor notes..." />
                </Col>

                {([
                  ['uniform','uniform'],
                  ['workQuality','workQuality'],
                  ['attendance','attendance'],
                  ['behavior','behavior'],
                  ['overall','overall'],
                ] as const).map(([k, label]) => (
                  <Col md={6} key={k}>
                    <Form.Label>{t(label)} ({t('outOf10')})</Form.Label>
                    <Form.Control
                      type="number"
                      min={0}
                      max={10}
                      value={(scores as any)[k]}
                      onChange={(e)=>setScores(s => ({...s, [k]: clamp10(Number(e.target.value)) }))}
                    />
                  </Col>
                ))}
              </Row>

              <div className="mt-3 soft-muted small">
                Total: <strong>{scores.uniform + scores.workQuality + scores.attendance + scores.behavior + scores.overall}</strong> / 50
              </div>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" style={{ borderRadius: 14 }} onClick={()=>setShowPerf(false)}>{t('cancel')}</Button>
          <Button style={{ borderRadius: 14, fontWeight: 950 }} onClick={() => {
            if (!selected) return
            if (!monthKey) return
            const entry: PerformanceEntry = {
              id: uuid(),
              employeeId: selected.id,
              period: 'MONTHLY',
              dateKey: monthKey,
              createdAt: new Date().toISOString(),
              ...scores,
              notes
            }
            setPerformance([...performance, entry])
            setShowPerf(false)
          }}>{t('save')}</Button>
        </Modal.Footer>
      </Modal>
    </Row>
  )
}
