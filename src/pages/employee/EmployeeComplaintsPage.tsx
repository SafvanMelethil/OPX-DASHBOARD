import { useMemo, useState } from 'react'
import { Button, Card, Col, Form, Row } from 'react-bootstrap'
import { v4 as uuid } from 'uuid'
import { getSession } from '../../lib/auth'
import { getComplaints, getEmployees, setComplaints } from '../../lib/storage'
import { ComplaintItem, ComplaintType, FileAttachment } from '../../lib/types'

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

export default function EmployeeComplaintsPage(){
  const session = getSession()
  const employees = useMemo(() => getEmployees(), [])
  const me = employees.find(e => e.id === (session && session.role === 'EMPLOYEE' ? session.employeeId : '')) || null

  const [type, setType] = useState<ComplaintType>('SUGGESTION')
  const [message, setMessage] = useState('')
  const [attachments, setAttachments] = useState<FileAttachment[]>([])
  const [ok, setOk] = useState<string | null>(null)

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
            <div className="smallcaps soft-muted">Communication</div>
            <div style={{ fontWeight: 950, fontSize: 20 }}>Complaints / Suggestions</div>
            <div className="soft-muted small">Your supervisor will see this in the supervisor dashboard.</div>

            {ok ? <div className="alert alert-success mt-3" style={{ borderRadius: 16 }}>{ok}</div> : null}

            <Row className="g-3 mt-1">
              <Col md={4}>
                <Form.Label>Type</Form.Label>
                <Form.Select value={type} onChange={(e)=>setType(e.target.value as any)}>
                  <option value="SUGGESTION">Suggestion</option>
                  <option value="COMPLAINT">Complaint</option>
                </Form.Select>
              </Col>
              <Col md={8}>
                <Form.Label>Message</Form.Label>
                <Form.Control value={message} onChange={(e)=>setMessage(e.target.value)} placeholder="Write your message..." />
              </Col>
              <Col xs={12}>
                <Form.Label>Attachments (optional)</Form.Label>
                <Form.Control type="file" multiple onChange={async (e)=>setAttachments(await toAttachments(e.target.files))} />
                <div className="soft-muted small mt-1">Up to 3 files stored locally (demo).</div>
              </Col>
            </Row>

            <div className="mt-3 d-flex justify-content-end">
              <Button
                style={{ borderRadius: 14, fontWeight: 950 }}
                onClick={() => {
                  setOk(null)
                  if (!message.trim()) return
                  const all = getComplaints()
                  const item: ComplaintItem = {
                    id: uuid(),
                    employeeId: me.id,
                    employeeSnapshot: { name: me.name, designation: me.designation, department: me.department, iqama: me.iqama, company: me.company },
                    type,
                    message: message.trim(),
                    attachments: attachments.length ? attachments : undefined,
                    status: 'NEW',
                    createdAt: new Date().toISOString()
                  }
                  setComplaints([item, ...all])
                  setMessage('')
                  setAttachments([])
                  setOk('Submitted successfully.')
                }}
              >
                Submit →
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
          </Card.Body>
        </Card>
      </Col>
    </Row>
  )
}
