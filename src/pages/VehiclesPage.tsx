import { useMemo, useState } from 'react'
import { Badge, Button, Card, Col, Form, Modal, Row } from 'react-bootstrap'
import { v4 as uuid } from 'uuid'
import { getSession } from '../lib/auth'
import { getEmployees, getVehicles, setVehicles } from '../lib/storage'
import { Vehicle } from '../lib/types'

function daysUntil(dateStr: string | undefined){
  if (!dateStr) return null
  const d = new Date(dateStr + 'T00:00:00')
  const now = new Date()
  const ms = d.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  return Math.floor(ms / (1000*60*60*24))
}
function statusColor(dateStr: string | undefined){
  const du = daysUntil(dateStr)
  if (du === null) return 'secondary'
  if (du < 0) return 'danger'
  if (du <= 30) return 'warning'
  return 'success'
}
function statusLabel(dateStr: string | undefined){
  const du = daysUntil(dateStr)
  if (du === null) return '—'
  if (du < 0) return 'EXPIRED'
  if (du <= 30) return 'DUE SOON'
  return 'OK'
}

async function filesToDataUrls(files: FileList | null): Promise<string[]>{
  if (!files || files.length === 0) return []
  const arr = Array.from(files).slice(0, 5) // limit 5 photos
  const toDataUrl = (f: File) => new Promise<string>((res) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result))
    r.readAsDataURL(f)
  })
  return Promise.all(arr.map(toDataUrl))
}

export default function VehiclesPage(){
  const session = getSession()
  const isSupervisor = session?.role === 'SUPERVISOR'

  const employees = useMemo(() => getEmployees(), [])
  const drivers = useMemo(() => {
    return employees.filter(e => {
      const d = (e.designation || '').toUpperCase()
      const dep = (e.department || '').toUpperCase()
      return d.includes('DRIVER') || dep.includes('DRIVER')
    })
  }, [employees])

  const [vehicles, setLocalVehicles] = useState<Vehicle[]>(getVehicles())
  const [selected, setSelected] = useState<Vehicle | null>(vehicles[0] || null)

  const [showEdit, setShowEdit] = useState(false)
  const [edit, setEdit] = useState<Vehicle | null>(null)

  const [showPhoto, setShowPhoto] = useState(false)
  const [photoIndex, setPhotoIndex] = useState(0)

  function saveAll(next: Vehicle[]){
    setLocalVehicles(next)
    setVehicles(next)
  }

  function openEdit(v?: Vehicle){
    const init: Vehicle = v ? {...v} : {
      id: uuid(),
      category: 'VANS',
      plateNo: '',
      modelNo: '',
      company: '',
      registrationNo: '',
      serviceDetails: '',
      fahssDate: '',
      tyreChangeDate: '',
      serviceDueDate: '',
      driverId: undefined,
      photos: [],
      createdAt: new Date().toISOString()
    }
    setEdit(init)
    setShowEdit(true)
  }

  const selectedDriver = selected?.driverId ? employees.find(e => e.id === selected.driverId) : null

  return (
    <Row className="g-3">
      <Col xl={4}>
        <Card className="glass2 border-0" style={{ borderRadius: 22 }}>
          <Card.Body className="p-3 p-md-4">
            <div className="d-flex align-items-end justify-content-between flex-wrap gap-2">
              <div>
                <div className="smallcaps soft-muted">Vehicles</div>
                <div style={{ fontWeight: 950, fontSize: 20 }}>Vehicle Registry</div>
              </div>
              {isSupervisor ? (
                <Button style={{ borderRadius: 14, fontWeight: 900 }} onClick={()=>openEdit()}>
                  + Add Vehicle
                </Button>
              ) : null}
            </div>

            <div className="mt-3 d-grid gap-2" style={{ maxHeight: 560, overflow: 'auto' }}>
              {vehicles.map(v => {
                const worst = ['fahssDate','tyreChangeDate','serviceDueDate']
                  .map(k => statusColor((v as any)[k]))
                  .includes('danger') ? 'danger'
                  : ['fahssDate','tyreChangeDate','serviceDueDate']
                    .map(k => statusColor((v as any)[k]))
                    .includes('warning') ? 'warning' : 'success'

                return (
                  <button
                    key={v.id}
                    className={"text-start w-100 btn " + (selected?.id === v.id ? 'btn-primary' : 'btn-outline-secondary')}
                    style={{ borderRadius: 18, padding: 14 }}
                    onClick={()=>setSelected(v)}
                  >
                    <div className="d-flex align-items-center justify-content-between">
                      <div style={{ fontWeight: 950 }}>{v.plateNo}</div>
                      <Badge bg={worst}>{v.category}</Badge>
                    </div>
                    <div className="small soft-muted">{v.company} • Model {v.modelNo}</div>
                  </button>
                )
              })}
              {vehicles.length === 0 ? <div className="soft-muted text-center py-4">No vehicles.</div> : null}
            </div>
          </Card.Body>
        </Card>
      </Col>

      <Col xl={8}>
        <Card className="glass2 border-0" style={{ borderRadius: 22, minHeight: 640 }}>
          <Card.Body className="p-3 p-md-4">
            {!selected ? (
              <div className="soft-muted text-center py-5">Select a vehicle to view details.</div>
            ) : (
              <>
                <div className="d-flex align-items-start justify-content-between flex-wrap gap-2">
                  <div>
                    <div className="smallcaps soft-muted">Vehicle Details</div>
                    <div style={{ fontWeight: 950, fontSize: 26 }}>{selected.plateNo}</div>
                    <div className="soft-muted">{selected.company} • Model {selected.modelNo}</div>
                  </div>
                  {isSupervisor ? (
                    <div className="d-flex gap-2">
                      <Button variant="outline-secondary" style={{ borderRadius: 14, fontWeight: 900 }} onClick={()=>openEdit(selected)}>✏️ Edit</Button>
                      <Button variant="outline-danger" style={{ borderRadius: 14, fontWeight: 900 }} onClick={()=>{
                        const next = vehicles.filter(x => x.id !== selected.id)
                        saveAll(next)
                        setSelected(next[0] || null)
                      }}>Delete</Button>
                    </div>
                  ) : null}
                </div>

                <Row className="g-3 mt-2">
                  <Col md={6}>
                    <Card className="glass border-0" style={{ borderRadius: 18 }}>
                      <Card.Body>
                        <div className="soft-muted small">Registration No</div>
                        <div style={{ fontWeight: 900 }}>{selected.registrationNo}</div>
                        <div className="soft-muted small mt-2">Service Details</div>
                        <div>{selected.serviceDetails || '—'}</div>
                      </Card.Body>
                    </Card>
                  </Col>

                  <Col md={6}>
                    <Card className="glass border-0" style={{ borderRadius: 18 }}>
                      <Card.Body className="d-grid gap-2">
                        <div className="d-flex align-items-center justify-content-between">
                          <div>
                            <div className="soft-muted small">Fahss Date</div>
                            <div style={{ fontWeight: 900 }}>{selected.fahssDate || '—'}</div>
                          </div>
                          <Badge bg={statusColor(selected.fahssDate)}>{statusLabel(selected.fahssDate)}</Badge>
                        </div>

                        <div className="d-flex align-items-center justify-content-between">
                          <div>
                            <div className="soft-muted small">Tyre Change Date</div>
                            <div style={{ fontWeight: 900 }}>{selected.tyreChangeDate || '—'}</div>
                          </div>
                          <Badge bg={statusColor(selected.tyreChangeDate)}>{statusLabel(selected.tyreChangeDate)}</Badge>
                        </div>

                        <div className="d-flex align-items-center justify-content-between">
                          <div>
                            <div className="soft-muted small">Service Due Date</div>
                            <div style={{ fontWeight: 900 }}>{selected.serviceDueDate || '—'}</div>
                          </div>
                          <Badge bg={statusColor(selected.serviceDueDate)}>{statusLabel(selected.serviceDueDate)}</Badge>
                        </div>
                      </Card.Body>
                    </Card>
                  </Col>

                  <Col xs={12}>
                    <Card className="glass border-0" style={{ borderRadius: 18 }}>
                      <Card.Body>
                        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                          <div>
                            <div className="soft-muted small">Driver</div>
                            <div style={{ fontWeight: 950, fontSize: 18 }}>{selectedDriver ? selectedDriver.name : 'Not assigned'}</div>
                            {selectedDriver ? <div className="soft-muted small">{selectedDriver.designation} • {selectedDriver.department} • {selectedDriver.iqama}</div> : null}
                          </div>
                          {selectedDriver ? (
                            <Button
                              variant="outline-primary"
                              style={{ borderRadius: 14, fontWeight: 900 }}
                              onClick={() => {
                                localStorage.setItem('upc_selected_employee', selectedDriver.id)
                                window.location.assign('/app/employees')
                              }}
                            >
                              Open Driver Profile →
                            </Button>
                          ) : null}
                        </div>
                      </Card.Body>
                    </Card>
                  </Col>

                  <Col xs={12}>
                    <Card className="glass border-0" style={{ borderRadius: 18 }}>
                      <Card.Body>
                        <div className="soft-muted small">Vehicle Photos</div>
                        {selected.photos?.length ? (
                          <div className="d-flex flex-wrap gap-2 mt-2">
                            {selected.photos.slice(0, 6).map((p, idx) => (
                              <button
                                key={idx}
                                className="btn p-0"
                                style={{ borderRadius: 14, overflow: 'hidden' }}
                                onClick={() => { setPhotoIndex(idx); setShowPhoto(true) }}
                                type="button"
                              >
                                <img src={p} style={{ width: 150, height: 110, objectFit: 'cover' }} />
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="soft-muted mt-1">No photos added.</div>
                        )}
                      </Card.Body>
                    </Card>
                  </Col>
                </Row>
              </>
            )}
          </Card.Body>
        </Card>
      </Col>

      <Modal show={showPhoto} onHide={()=>setShowPhoto(false)} size="xl" centered>
  <Modal.Header closeButton>
    <Modal.Title style={{ fontWeight: 950 }}>Vehicle Photo</Modal.Title>
  </Modal.Header>
  <Modal.Body className="text-center">
    {selected?.photos?.length ? (
      <img
        src={selected.photos[Math.min(photoIndex, selected.photos.length - 1)]}
        style={{ maxWidth: '100%', maxHeight: '70vh', borderRadius: 18 }}
      />
    ) : (
      <div className="soft-muted">No photo.</div>
    )}
  </Modal.Body>
  <Modal.Footer className="d-flex justify-content-between">
    <Button
      type="button"
      variant="outline-secondary"
      style={{ borderRadius: 14, fontWeight: 900 }}
      disabled={!selected?.photos?.length || photoIndex <= 0}
      onClick={() => setPhotoIndex(i => Math.max(0, i-1))}
    >
      ← Prev
    </Button>
    <Button
      type="button"
      variant="outline-secondary"
      style={{ borderRadius: 14, fontWeight: 900 }}
      onClick={()=>setShowPhoto(false)}
    >
      Close
    </Button>
    <Button
      type="button"
      variant="outline-secondary"
      style={{ borderRadius: 14, fontWeight: 900 }}
      disabled={!selected?.photos?.length || photoIndex >= ((selected?.photos?.length || 1) - 1)}
      onClick={() => setPhotoIndex(i => Math.min((selected?.photos?.length || 1) - 1, i+1))}
    >
      Next →
    </Button>
  </Modal.Footer>
</Modal>

<Modal show={showEdit} onHide={()=>setShowEdit(false)} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontWeight: 950 }}>{edit?.plateNo ? 'Edit Vehicle' : 'Add Vehicle'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {edit ? (
            <Row className="g-3">
              <Col md={4}>
                <Form.Label>Category</Form.Label>
                <Form.Select value={edit.category} onChange={(e)=>setEdit({...edit, category: e.target.value as any})}>
                  <option value="HEAVY">HEAVY</option>
                  <option value="VANS">VANS</option>
                  <option value="BUSES">BUSES</option>
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>Plate No</Form.Label>
                <Form.Control value={edit.plateNo} onChange={(e)=>setEdit({...edit, plateNo: e.target.value})} />
              </Col>
              <Col md={4}>
                <Form.Label>Model No</Form.Label>
                <Form.Control value={edit.modelNo} onChange={(e)=>setEdit({...edit, modelNo: e.target.value})} />
              </Col>

              <Col md={6}>
                <Form.Label>Vehicle Company</Form.Label>
                <Form.Control value={edit.company} onChange={(e)=>setEdit({...edit, company: e.target.value})} />
              </Col>
              <Col md={6}>
                <Form.Label>Registration No</Form.Label>
                <Form.Control value={edit.registrationNo} onChange={(e)=>setEdit({...edit, registrationNo: e.target.value})} />
              </Col>

              <Col xs={12}>
                <Form.Label>Service Details</Form.Label>
                <Form.Control as="textarea" rows={2} value={edit.serviceDetails} onChange={(e)=>setEdit({...edit, serviceDetails: e.target.value})} />
              </Col>

              <Col md={4}>
                <Form.Label>Fahss Date</Form.Label>
                <Form.Control type="date" value={edit.fahssDate} onChange={(e)=>setEdit({...edit, fahssDate: e.target.value})} />
              </Col>
              <Col md={4}>
                <Form.Label>Tyre Change Date</Form.Label>
                <Form.Control type="date" value={edit.tyreChangeDate} onChange={(e)=>setEdit({...edit, tyreChangeDate: e.target.value})} />
              </Col>
              <Col md={4}>
                <Form.Label>Service Due Date</Form.Label>
                <Form.Control type="date" value={edit.serviceDueDate || ''} onChange={(e)=>setEdit({...edit, serviceDueDate: e.target.value})} />
              </Col>

              <Col xs={12}>
                <Form.Label>Driver (from employee list)</Form.Label>
                <Form.Select value={edit.driverId || ''} onChange={(e)=>setEdit({...edit, driverId: e.target.value || undefined})}>
                  <option value="">-- Select Driver --</option>
                  {drivers.map(d => (
                    <option key={d.id} value={d.id}>{d.name} ({d.iqama})</option>
                  ))}
                </Form.Select>
              </Col>

              <Col xs={12}>
                <Form.Label>Vehicle Photos (add / replace)</Form.Label>
                <Form.Control
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={async (e) => {
                    const urls = await filesToDataUrls(e.target.files)
                    if (!urls.length) return
                    setEdit({ ...edit, photos: urls })
                  }}
                />
                <div className="soft-muted small mt-1">Upload up to 5 images. Stored locally (demo).</div>

                {edit.photos?.length ? (
                  <div className="d-flex flex-wrap gap-2 mt-2">
                    {edit.photos.map((p, idx) => (
                      <img key={idx} src={p} style={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 12 }} />
                    ))}
                  </div>
                ) : null}
              </Col>
            </Row>
          ) : null}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" style={{ borderRadius: 14 }} onClick={()=>setShowEdit(false)}>Cancel</Button>
          <Button style={{ borderRadius: 14, fontWeight: 950 }} onClick={()=>{
            if (!edit) return
            const next = vehicles.some(v => v.id === edit.id)
              ? vehicles.map(v => v.id === edit.id ? edit : v)
              : [edit, ...vehicles]
            saveAll(next)
            setSelected(edit)
            setShowEdit(false)
          }}>Save</Button>
        </Modal.Footer>
      </Modal>
    </Row>
  )
}
