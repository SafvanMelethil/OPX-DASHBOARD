import { useMemo, useState } from 'react'
import { Button, Card, Col, Form, Row, Table, Badge } from 'react-bootstrap'
import { getSession } from '../../lib/auth'
import { getEmployees, setEmployees } from '../../lib/storage'

export default function EmployeeProfilePage(){
  const session = getSession()
  const employees = useMemo(() => getEmployees(), [])
  const me = employees.find(e => e.id === (session && session.role === 'EMPLOYEE' ? session.employeeId : '')) || null
  const [img, setImg] = useState<string | null>(me?.profileImage || null)

  async function onImage(file: File | null){
    if (!file) return
    const url = await new Promise<string>((res) => {
      const r = new FileReader()
      r.onload = () => res(String(r.result))
      r.readAsDataURL(file)
    })
    setImg(url)
    if (!me) return
    const next = employees.map(e => e.id === me.id ? ({...e, profileImage: url}) : e)
    setEmployees(next)
  }

  if (!session || session.role !== 'EMPLOYEE' || !me){
    return (
      <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
        <Card.Body className="p-4 soft-muted">Employee profile not available.</Card.Body>
      </Card>
    )
  }

  const fields = Object.entries(me)
    .filter(([k]) => !['profileImage'].includes(k))
    .filter(([k,v]) => typeof v !== 'object')

  return (
    <Row className="g-3">
      <Col lg={4}>
        <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
          <Card.Body className="p-4 text-center">
            <div className="mb-3">
              <div className="mx-auto" style={{ width: 140, height: 140, borderRadius: '50%', overflow: 'hidden', background: 'rgba(148,163,184,.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {img ? <img src={img} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ fontSize: 54 }}>👤</div>}
              </div>
            </div>
            <div style={{ fontWeight: 950, fontSize: 20 }}>{me.name}</div>
            <div className="soft-muted">{me.designation}</div>
            <div className="mt-2 d-flex justify-content-center gap-2 flex-wrap">
              <Badge bg="info">{me.department}</Badge>
              <Badge bg="secondary">{me.company}</Badge>
            </div>

            <div className="mt-3 text-start">
              <Form.Label style={{ fontWeight: 800 }}>Upload Profile Image</Form.Label>
              <Form.Control type="file" accept="image/*" onChange={(e)=>onImage(e.target.files?.[0] || null)} />
              <div className="soft-muted small mt-1">Image stored locally (demo).</div>
            </div>
          </Card.Body>
        </Card>
      </Col>

      <Col lg={8}>
        <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
          <Card.Body className="p-3 p-md-4">
            <div className="smallcaps soft-muted">My Data</div>
            <div style={{ fontWeight: 950, fontSize: 20 }}>Employee Profile</div>

            <div className="table-responsive mt-3">
              <Table className="align-middle mb-0">
                <tbody>
                  {fields.map(([k,v]) => (
                    <tr key={k}>
                      <td style={{ width: 220, fontWeight: 900 }}>{k}</td>
                      <td>{String(v ?? '')}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>

          </Card.Body>
        </Card>
      </Col>
    </Row>
  )
}
