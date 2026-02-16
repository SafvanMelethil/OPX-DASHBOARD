import { useMemo, useState } from 'react'
import { Badge, Button, Card, Col, Form, Modal, Row, Table } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import { v4 as uuid } from 'uuid'
import { getEmployees, getPerformance, setPerformance } from '../lib/storage'
import { currentMonthKey, normalizeMonthKey } from '../lib/dateKey'
import { getSession } from '../lib/auth'
import { PerformanceEntry } from '../lib/types'

function pct(total: number){ return Math.round((total/50)*100) }
function clamp10(v: number){ return Math.max(0, Math.min(10, v)) }

export default function PerformancePage(){
  const { t } = useTranslation()
  const session = getSession()
  const isSupervisor = session?.role === 'SUPERVISOR'

  const employees = useMemo(() => getEmployees(), [])
  const [perf, setPerf] = useState(() => getPerformance().filter(p => p.period === 'MONTHLY'))

  const [month, setMonth] = useState(currentMonthKey())
  const [dept, setDept] = useState('ALL')
  const [desig, setDesig] = useState('ALL')

  // Edit modal
  const [showEdit, setShowEdit] = useState(false)
  const [edit, setEdit] = useState<PerformanceEntry | null>(null)

  const departments = useMemo(() => {
    const s = new Set(employees.map(e => e.department).filter(Boolean))
    return ['ALL', ...Array.from(s).sort()]
  }, [employees])

  const designations = useMemo(() => {
    const s = new Set(employees.map(e => e.designation).filter(Boolean))
    return ['ALL', ...Array.from(s).sort()]
  }, [employees])

  const rows = useMemo(() => {
    const monthPerf = perf.filter(p => p.dateKey === month)
    const merged = monthPerf.map(p => {
      const e = employees.find(x => x.id === p.employeeId)
      const total = p.uniform + p.workQuality + p.attendance + p.behavior + p.overall
      return {
        entry: p,
        employeeId: p.employeeId,
        name: e?.name || 'Unknown',
        designation: e?.designation || '',
        department: e?.department || '',
        uniform: p.uniform,
        workQuality: p.workQuality,
        attendance: p.attendance,
        behavior: p.behavior,
        overall: p.overall,
        total,
        percentage: pct(total)
      }
    })
    return merged
      .filter(r => (dept === 'ALL' ? true : r.department === dept))
      .filter(r => (desig === 'ALL' ? true : r.designation === desig))
      .sort((a,b)=> b.total - a.total)
  }, [employees, perf, month, dept, desig])

  function exportExcel(){
    const data = rows.map((r, i) => ({
      'S.NO': i+1,
      'NAME': r.name,
      'DESIGNATION': r.designation,
      'DEPARTMENT': r.department,
      'UNIFORM': r.uniform,
      'WORK QUALITY': r.workQuality,
      'ATTENDANCE': r.attendance,
      'BEHAVIOR': r.behavior,
      'OVERALL': r.overall,
      'TOTAL / 50': r.total,
      'PERCENTAGE': r.percentage + '%'
    }))
    const ws = XLSX.utils.json_to_sheet(data)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Performance')
    const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
    saveAs(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `UPC_Performance_${month}.xlsx`
    )
  }

  function openEdit(entry: PerformanceEntry){
    setEdit({ ...entry })
    setShowEdit(true)
  }

  function saveEdit(){
    if (!edit) return
    const all = getPerformance() // always edit on full storage list
    const next = all.map(p => p.id === edit.id ? edit : p)
    setPerformance(next)
    setPerf(next.filter(p => p.period === 'MONTHLY'))
    setShowEdit(false)
  }

  function deleteEntry(id: string){
    const all = getPerformance()
    const next = all.filter(p => p.id !== id)
    setPerformance(next)
    setPerf(next.filter(p => p.period === 'MONTHLY'))
  }

  if (!isSupervisor){
    return (
      <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
        <Card.Body className="p-4 soft-muted">Supervisor only.</Card.Body>
      </Card>
    )
  }

  return (
    <>
      <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
        <Card.Body className="p-3 p-md-4">
          <div className="d-flex flex-wrap align-items-end justify-content-between gap-2">
            <div>
              <div className="smallcaps soft-muted">{t('performance')}</div>
              <div style={{ fontWeight: 950, fontSize: 20 }}>Monthly Performance Report</div>
            </div>
            <div className="d-flex gap-2 flex-wrap">
              <Button onClick={exportExcel} style={{ borderRadius: 14, fontWeight: 900 }}>⬇️ {t('downloadExcel')}</Button>
            </div>
          </div>

          <Row className="g-2 mt-2">
            <Col md={3}>
              <Form.Label>Month</Form.Label>
              <Form.Control type="month" value={month} onChange={(e)=>setMonth(normalizeMonthKey(e.target.value))} />
            </Col>
            <Col md={4}>
              <Form.Label>{t('department')}</Form.Label>
              <Form.Select value={dept} onChange={(e)=>setDept(e.target.value)}>
                {departments.map(d => <option key={d} value={d}>{d}</option>)}
              </Form.Select>
            </Col>
            <Col md={5}>
              <Form.Label>{t('designation')}</Form.Label>
              <Form.Select value={desig} onChange={(e)=>setDesig(e.target.value)}>
                {designations.map(d => <option key={d} value={d}>{d}</option>)}
              </Form.Select>
            </Col>
          </Row>

          <div className="table-responsive mt-3">
            <Table hover className="align-middle">
              <thead>
                <tr>
                  <th style={{ width: 60 }}>S.NO</th>
                  <th>NAME</th>
                  <th>DESIGNATION</th>
                  <th>DEPARTMENT</th>
                  <th>U</th>
                  <th>WQ</th>
                  <th>A</th>
                  <th>B</th>
                  <th>O</th>
                  <th>TOTAL</th>
                  <th>%</th>
                  <th style={{ width: 130 }}>Edit</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.entry.id}>
                    <td>{i+1}</td>
                    <td style={{ fontWeight: 900 }}>{r.name}</td>
                    <td>{r.designation}</td>
                    <td><Badge bg="secondary">{r.department}</Badge></td>
                    <td>{r.uniform}</td>
                    <td>{r.workQuality}</td>
                    <td>{r.attendance}</td>
                    <td>{r.behavior}</td>
                    <td>{r.overall}</td>
                    <td style={{ fontWeight: 900 }}>{r.total}/50</td>
                    <td><Badge bg={r.percentage >= 90 ? 'success' : r.percentage >= 75 ? 'warning' : 'danger'}>{r.percentage}%</Badge></td>
                    <td className="d-flex gap-2">
                      <Button size="sm" variant="outline-secondary" style={{ borderRadius: 12, fontWeight: 900 }} onClick={()=>openEdit(r.entry)}>
                        ✏️
                      </Button>
                      <Button size="sm" variant="outline-danger" style={{ borderRadius: 12, fontWeight: 900 }} onClick={()=>deleteEntry(r.entry.id)}>
                        🗑️
                      </Button>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td colSpan={12} className="text-center soft-muted py-4">No data for selected filters.</td></tr>
                )}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>

      <Modal show={showEdit} onHide={()=>setShowEdit(false)} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontWeight: 950 }}>Edit Monthly Performance</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {edit ? (
            <>
              <Row className="g-3">
                <Col md={4}>
                  <Form.Label>Month</Form.Label>
                  <Form.Control type="month" value={edit.dateKey} onChange={(e)=>setEdit({ ...edit, dateKey: normalizeMonthKey(e.target.value) })} />
                </Col>
                <Col md={8}>
                  <Form.Label>Notes</Form.Label>
                  <Form.Control value={edit.notes || ''} onChange={(e)=>setEdit({ ...edit, notes: e.target.value })} />
                </Col>

                <Col md={6}>
                  <Form.Label>{t('uniform')} ({t('outOf10')})</Form.Label>
                  <Form.Control type="number" min={0} max={10} value={edit.uniform} onChange={(e)=>setEdit({ ...edit, uniform: clamp10(Number(e.target.value)) })} />
                </Col>
                <Col md={6}>
                  <Form.Label>{t('workQuality')} ({t('outOf10')})</Form.Label>
                  <Form.Control type="number" min={0} max={10} value={edit.workQuality} onChange={(e)=>setEdit({ ...edit, workQuality: clamp10(Number(e.target.value)) })} />
                </Col>
                <Col md={6}>
                  <Form.Label>{t('attendance')} ({t('outOf10')})</Form.Label>
                  <Form.Control type="number" min={0} max={10} value={edit.attendance} onChange={(e)=>setEdit({ ...edit, attendance: clamp10(Number(e.target.value)) })} />
                </Col>
                <Col md={6}>
                  <Form.Label>{t('behavior')} ({t('outOf10')})</Form.Label>
                  <Form.Control type="number" min={0} max={10} value={edit.behavior} onChange={(e)=>setEdit({ ...edit, behavior: clamp10(Number(e.target.value)) })} />
                </Col>
                <Col md={6}>
                  <Form.Label>{t('overall')} ({t('outOf10')})</Form.Label>
                  <Form.Control type="number" min={0} max={10} value={edit.overall} onChange={(e)=>setEdit({ ...edit, overall: clamp10(Number(e.target.value)) })} />
                </Col>
                <Col md={6}>
                  <Form.Label>Total</Form.Label>
                  <div className="p-2 glass" style={{ borderRadius: 14, fontWeight: 900 }}>
                    {edit.uniform + edit.workQuality + edit.attendance + edit.behavior + edit.overall} / 50
                  </div>
                </Col>
              </Row>
            </>
          ) : null}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" style={{ borderRadius: 14, fontWeight: 900 }} onClick={()=>setShowEdit(false)}>Cancel</Button>
          <Button style={{ borderRadius: 14, fontWeight: 950 }} onClick={saveEdit}>Save Changes</Button>
        </Modal.Footer>
      </Modal>
    </>
  )
}
