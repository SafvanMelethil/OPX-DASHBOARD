export type Session = { role: 'SUPERVISOR'; username: string; displayName: string }

const ADMINS: Array<{ username: string; password: string; displayName: string }> = [
  { username: 'admin1', password: 'UPC@123', displayName: 'Supervisor 1' },
  { username: 'admin2', password: 'UPC@123', displayName: 'Supervisor 2' },
  { username: 'admin3', password: 'UPC@123', displayName: 'Supervisor 3' }
]

const KEY = 'upc_session_v4'

function safeSet(storage: Storage, key: string, value: string){
  try { storage.setItem(key, value) } catch { /* ignore */ }
}
function safeGet(storage: Storage, key: string){
  try { return storage.getItem(key) } catch { return null }
}
function safeRemove(storage: Storage, key: string){
  try { storage.removeItem(key) } catch { /* ignore */ }
}

function persist(session: Session){
  const payload = JSON.stringify({ session, at: new Date().toISOString() })
  safeSet(window.sessionStorage, KEY, payload)
  safeSet(window.localStorage, KEY, payload)
}

export function loginSupervisor(username: string, password: string): Session | null {
  const u = (username || '').trim()
  const p = (password || '').trim()
  const found = ADMINS.find(a => a.username === u && a.password === p)
  if (!found) return null
  const session: Session = { role: 'SUPERVISOR', username: found.username, displayName: found.displayName }
  persist(session)
  return session
}

export function logout(){
  safeRemove(window.sessionStorage, KEY)
  safeRemove(window.localStorage, KEY)
}

export function getSession(): Session | null {
  try {
    const raw = safeGet(window.sessionStorage, KEY) || safeGet(window.localStorage, KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { session: Session }
    return parsed.session
  } catch {
    return null
  }
}
