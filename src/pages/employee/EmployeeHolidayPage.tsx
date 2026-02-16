import { useMemo, useState } from 'react'
import { Button, Card, Col, Form, Row, Badge } from 'react-bootstrap'
import { v4 as uuid } from 'uuid'
import { getSession } from '../../lib/auth'
import { getEmployees, getHolidays, setHolidays } from '../../lib/storage'
import { HolidayRequest, HolidayType, FileAttachment } from '../../lib/types'

async function toAttachments(files: FileList | null): Promise<FileAttachment[]>{
  if (!files || files.length === 0) return []
  const arr = Array.from(files).slice(0, 3)
  const toDataUrl = (f: File) => new Promise<FileAttachment>((res) => {
    const r = new FileReader()
    r.onload = () => res({ name: f.name, mime: f.type || 'application/octet-stream', dataUrl: String(r.result) })
    r.readAsDataURL(f)
  })
  return Promise.all(arr.map(toDataUrl))
}

export default function EmployeeHolidayPage(){
  const session = getSession()
  const employees = useMemo(() => getEmployees(), [])
  const me = employees.find(e => e.id === (session && session.role === 'EMPLOYEE' ? session.employeeId : '')) || null

  const [type, setType] = useState<HolidayType>('ANNUAL')
  const [reason, setReason] = useState('')
  const [ticketSponsoredBy, setTicketSponsoredBy] = useState('UNITED')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [attachments, setAttachments] = useState<FileAttachment[]>([])
  const [ok, setOk] = useState<string | null>(null)

  const lastHoliday = useMemo(() => {
    if (!me) return null
    const reqs = getHolidays().filter(h => h.employeeId === me.id).sort((a,b)=>a.createdAt < b.createdAt ? 1 : -1)
    return reqs[0]?.endDate || null
  }, [me])

  if (!session || session.role !== 'EMPLOYEE' || !me){
    return (
      <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
        <Card.Body className="p-4 soft-muted">Employee only.</Card.Body>
      </Card>
    )
  }

  return (
    <Row className="g-3">
      <Col xl={8}>
        <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
          <Card.Body className="p-3 p-md-4">
            <div className="d-flex align-items-end justify-content-between flex-wrap gap-2">
              <div>
                <div className="smallcaps soft-muted">Holiday</div>
                <div style={{ fontWeight: 950, fontSize: 20 }}>Apply for Holiday</div>
                <div className="soft-muted small">Supervisor will approve/reject. You will see status in “My Requests”.</div>
              </div>
              {lastHoliday ? <Badge bg="secondary">Last Holiday End: {lastHoliday}</Badge> : null}
            </div>

            {ok ? <div className="alert alert-success mt-3" style={{ borderRadius: 16 }}>{ok}</div> : null}

            <Row className="g-3 mt-1">
              <Col md={4}>
                <Form.Label>Type</Form.Label>
                <Form.Select value={type} onChange={(e)=>setType(e.target.value as any)}>
                  <option value="ANNUAL">ANNUAL</option>
                  <option value="EMERGENCY">EMERGENCY</option>
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>Air Ticket Sponsored By</Form.Label>
                <Form.Control value={ticketSponsoredBy} onChange={(e)=>setTicketSponsoredBy(e.target.value)} placeholder="UNITED / AFACOM / ..." />
              </Col>
              <Col md={4}>
                <Form.Label>Employee ID</Form.Label>
                <Form.Control value={me.iqama} disabled />
              </Col>

              <Col md={6}>
                <Form.Label>Leave Start</Form.Label>
                <Form.Control type="date" value={startDate} onChange={(e)=>setStartDate(e.target.value)} />
              </Col>
              <Col md={6}>
                <Form.Label>Leave End</Form.Label>
                <Form.Control type="date" value={endDate} onChange={(e)=>setEndDate(e.target.value)} />
              </Col>

              <Col xs={12}>
                <Form.Label>Reason (required for Emergency, optional for Annual)</Form.Label>
                <Form.Control as="textarea" rows={3} value={reason} onChange={(e)=>setReason(e.target.value)} placeholder="Write your reason..." />
              </Col>

              <Col xs={12}>
                <Form.Label>Attach document (optional)</Form.Label>
                <Form.Control type="file" multiple onChange={async (e)=>setAttachments(await toAttachments(e.target.files))} />
                <div className="soft-muted small mt-1">Up to 3 files stored locally (demo).</div>
              </Col>
            </Row>

            <div className="mt-3 d-flex justify-content-end">
              <Button
                style={{ borderRadius: 14, fontWeight: 950 }}
                onClick={() => {
                  setOk(null)
                  if (!startDate || !endDate) return
                  if (type === 'EMERGENCY' && !reason.trim()) return
                  const all = getHolidays()
                  const req: HolidayRequest = {
                    id: uuid(),
                    employeeId: me.id,
                    employeeSnapshot: { name: me.name, designation: me.designation, department: me.department, iqama: me.iqama, company: me.company },
                    type,
                    reason: reason.trim() ? reason.trim() : undefined,
                    attachments: attachments.length ? attachments : undefined,
                    ticketSponsoredBy,
                    startDate,
                    endDate,
                    lastHolidayDate: lastHoliday || undefined,
                    status: 'PENDING',
                    createdAt: new Date().toISOString()
                  }
                  setHolidays([req, ...all])
                  setReason('')
                  setStartDate('')
                  setEndDate('')
                  setAttachments([])
                  setOk('Request submitted successfully.')
                }}
              >
                Submit Request →
              </Button>
            </div>
          </Card.Body>
        </Card>
      </Col>

      <Col xl={4}>
        <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
          <Card.Body className="p-3 p-md-4">
            <div className="smallcaps soft-muted">My Info</div>
            <div style={{ fontWeight: 950, fontSize: 18 }}>{me.name}</div>
            <div className="soft-muted small">{me.designation} • {me.department}</div>
            <div className="mt-2 d-flex gap-2 flex-wrap">
              <Badge bg="info">{me.company}</Badge>
              <Badge bg="secondary">{me.area || '—'}</Badge>
            </div>

            <div className="mt-3 soft-muted small">
              Emergency requests require a reason. Attachments are optional.
            </div>
          </Card.Body>
        </Card>
      </Col>
    </Row>
  )
}
