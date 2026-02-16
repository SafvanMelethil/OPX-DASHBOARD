import { useMemo } from 'react'
import { Badge, Card, Table } from 'react-bootstrap'
import { getSession } from '../../lib/auth'
import { getHolidays } from '../../lib/storage'

export default function EmployeeRequestsPage(){
  const session = getSession()
  const holidays = useMemo(() => getHolidays(), [])
  const my = useMemo(() => {
    if (!session || session.role !== 'EMPLOYEE') return []
    return holidays.filter(h => h.employeeId === session.employeeId).sort((a,b)=>a.createdAt < b.createdAt ? 1 : -1)
  }, [session, holidays])

  if (!session || session.role !== 'EMPLOYEE'){
    return (
      <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
        <Card.Body className="p-4 soft-muted">Employee only.</Card.Body>
      </Card>
    )
  }

  const badge = (s: string) => s === 'APPROVED' ? 'success' : s === 'REJECTED' ? 'danger' : 'warning'

  return (
    <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
      <Card.Body className="p-3 p-md-4">
        <div className="smallcaps soft-muted">My Requests</div>
        <div style={{ fontWeight: 950, fontSize: 20 }}>Holiday Requests Status</div>

        <div className="table-responsive mt-3">
          <Table hover className="align-middle">
            <thead>
              <tr>
                <th>#</th>
                <th>Type</th>
                <th>From → To</th>
                <th>Status</th>
                <th>Decided By</th>
              </tr>
            </thead>
            <tbody>
              {my.map((h, idx) => (
                <tr key={h.id}>
                  <td>{idx+1}</td>
                  <td><Badge bg={h.type === 'ANNUAL' ? 'info' : 'warning'}>{h.type}</Badge></td>
                  <td>{h.startDate} → {h.endDate}</td>
                  <td><Badge bg={badge(h.status)}>{h.status}</Badge></td>
                  <td>{h.decidedBy ? `${h.decidedBy} (${new Date(h.decidedAt || '').toLocaleString()})` : '—'}</td>
                </tr>
              ))}
              {my.length === 0 && (
                <tr><td colSpan={5} className="text-center soft-muted py-4">No requests yet.</td></tr>
              )}
            </tbody>
          </Table>
        </div>
      </Card.Body>
    </Card>
  )
}
