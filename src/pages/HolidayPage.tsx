import { useMemo, useState } from 'react'
import { Button, Card, Col, Form, Modal, Row } from 'react-bootstrap'
import { useTranslation } from 'react-i18next'
import { v4 as uuid } from 'uuid'
import { buildLeaveRequestPdf } from '../lib/pdf'
import { HolidayRequest } from '../lib/types'
import { getEmployees, getHolidays, setHolidays } from '../lib/storage'

export default function HolidayPage(){
  const { t, i18n } = useTranslation()
  const employees = useMemo(() => getEmployees(), [])
  const [iqama, setIqama] = useState('')
  const [ticketSponsoredBy, setTicketSponsoredBy] = useState('UNITED')
  const [type, setType] = useState<'EMERGENCY'|'ANNUAL'>('ANNUAL')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [showPreview, setShowPreview] = useState(false)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)

  const employee = employees.find(e => e.iqama === iqama.trim()) || null

  const lastHoliday = useMemo(() => {
    if (!employee) return null
    const requests = getHolidays().filter(h => h.employeeId === employee.id).sort((a,b)=>a.createdAt < b.createdAt ? 1 : -1)
    return requests[0]?.endDate || null
  }, [employee, showPreview])

  function makeRequest(): HolidayRequest | null{
    if (!employee) return null
    if (!startDate || !endDate) return null
    return {
      id: uuid(),
      employeeId: employee.id,
      employeeSnapshot: { name: employee.name, designation: employee.designation, department: employee.department, iqama: employee.iqama, company: employee.company },
      type,
      ticketSponsoredBy,
      startDate,
      endDate,
      lastHolidayDate: lastHoliday || undefined,
      createdAt: new Date().toISOString()
    }
  }

  return (
    <Row className="g-3">
      <Col xs={12}>
        <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
          <Card.Body className="p-3 p-md-4">
            <div className="d-flex align-items-end justify-content-between flex-wrap gap-2">
              <div>
                <div className="smallcaps soft-muted">{t('holiday')}</div>
                <div style={{ fontWeight: 900, fontSize: 20 }}>{t('requestHoliday')}</div>
              </div>
            </div>

            <Row className="g-3 mt-1">
              <Col md={4}>
                <Form.Label>{t('iqama')}</Form.Label>
                <Form.Control value={iqama} onChange={(e)=>setIqama(e.target.value)} placeholder="2123..." />
              </Col>
              <Col md={4}>
                <Form.Label>{t('holidayType')}</Form.Label>
                <Form.Select value={type} onChange={(e)=>setType(e.target.value as any)}>
                  <option value="EMERGENCY">{t('emergency')}</option>
                  <option value="ANNUAL">{t('annual')}</option>
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>{t('ticketSponsoredBy')}</Form.Label>
                <Form.Control value={ticketSponsoredBy} onChange={(e)=>setTicketSponsoredBy(e.target.value)} placeholder="UNITED / AFACOM / ..." />
              </Col>

              <Col md={6}>
                <Form.Label>{t('startDate')}</Form.Label>
                <Form.Control type="date" value={startDate} onChange={(e)=>setStartDate(e.target.value)} />
              </Col>
              <Col md={6}>
                <Form.Label>{t('endDate')}</Form.Label>
                <Form.Control type="date" value={endDate} onChange={(e)=>setEndDate(e.target.value)} />
              </Col>

              <Col xs={12}>
                <Card className="brand-gradient border-0" style={{ borderRadius: 18 }}>
                  <Card.Body>
                    {!employee ? (
                      <div className="soft-muted">Enter an iqama number to fetch employee details.</div>
                    ) : (
                      <Row className="g-2">
                        <Col md={8}>
                          <div style={{ fontWeight: 900 }}>{employee.name}</div>
                          <div className="soft-muted small">{employee.designation} • {employee.department} • {employee.company}</div>
                        </Col>
                        <Col md={4} className="text-md-end">
                          <div className="smallcaps soft-muted">{t('lastHoliday')}</div>
                          <div style={{ fontWeight: 900 }}>{lastHoliday || '-'}</div>
                        </Col>
                      </Row>
                    )}
                  </Card.Body>
                </Card>
              </Col>

              <Col xs={12} className="d-flex gap-2 justify-content-end">
                <Button
                  variant="outline-secondary"
                  style={{ borderRadius: 14, fontWeight: 800 }}
                  onClick={() => {
                    const req = makeRequest()
                    if (!req) return
                    const doc = buildLeaveRequestPdf(req, { lang: i18n.language === 'ar' ? 'ar' : 'en' })
                    const blob = doc.output('blob')
                    const url = URL.createObjectURL(blob)
                    setPdfUrl(url)
                    setShowPreview(true)
                  }}
                >
                  👁️ {t('previewPdf')}
                </Button>

                <Button
                  style={{ borderRadius: 14, fontWeight: 800 }}
                  onClick={() => {
                    const req = makeRequest()
                    if (!req) return
                    const existing = getHolidays()
                    setHolidays([req, ...existing])

                    // also download directly
                    const doc = buildLeaveRequestPdf(req, { lang: i18n.language === 'ar' ? 'ar' : 'en' })
                    doc.save(`LeaveRequest_${req.employeeSnapshot.iqama}_${req.startDate}_to_${req.endDate}.pdf`)
                  }}
                >
                  💾 {t('downloadPdf')}
                </Button>
              </Col>
            </Row>
          </Card.Body>
        </Card>
      </Col>

      <Modal show={showPreview} onHide={()=>setShowPreview(false)} size="xl" centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontWeight: 900 }}>{t('leaveRequestForm')}</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ height: '80vh' }}>
          {pdfUrl ? (
            <iframe title="pdf" src={pdfUrl} style={{ width: '100%', height: '100%', border: 0, borderRadius: 14 }} />
          ) : null}
        </Modal.Body>
      </Modal>
    </Row>
  )
}
