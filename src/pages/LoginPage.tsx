import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { loginSupervisor } from "../lib/auth"




export default function LoginPage() {
  const nav = useNavigate()
  const [inView, setInView] = useState(false)

  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setInView(true), 120)
    return () => clearTimeout(t)
  }, [])

  const renderLine = (text: string, baseDelay: number) => (
    <div className="upc-login-line">
      {text.split("").map((ch, i) => (
        <span
          key={`${baseDelay}-${i}`}
          className="upc-login-char"
          style={{ animationDelay: `${baseDelay + i * 35}ms` }}
        >
          {ch === " " ? "\u00A0" : ch}
        </span>
      ))}
    </div>
  )

  const handleSubmit = (e: React.FormEvent) => {
  e.preventDefault()
  setError(null)
  setLoading(true)

  const session = loginSupervisor(username, password)

  if (!session) {
    setLoading(false)
    setError("Invalid username or password")
    return
  }

  setLoading(false)
  nav("/app/employees")
}

  return (
    <div className="upc-login">
      <div className="upc-login-bg" />
      <div className="upc-login-noise" />

      <div className="upc-login-center">
        <div className={`upc-login-wrap ${inView ? "is-in" : ""}`}>
        
          <div className="upc-login-kicker">SIGN IN</div>

          <h1 className="upc-login-title text-center" style={{ lineHeight: 1.1 }}>
          <div style={{ fontSize: 64, fontWeight: 900 }}>UPC</div>
            <div style={{ fontSize: 34, fontWeight: 800, whiteSpace: "nowrap" }}>
              Fleet & Process Manager
          </div>
            </h1>


          <form className="upc-login-form" onSubmit={handleSubmit}>
            <div className="upc-login-field">
              <label className="upc-login-label">Username</label>
              <input
                className="upc-login-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                autoComplete="username"
              />
            </div>

            <div className="upc-login-field">
              <label className="upc-login-label">Password</label>
              <input
                className="upc-login-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
              />
            </div>

            {error && <div className="upc-login-error">{error}</div>}

            <button className="upc-login-btn" disabled={loading}>
              {loading ? "Signing in..." : "Login"} <span className="arrow">→</span>
            </button>
          </form>

          <a
            className="upc-login-footer"
            href="http://bit.ly/SafvanMelethil"
            target="_blank"
            rel="noreferrer"
          >
            Created by <b>Safvan Melethil</b>
          </a>
        </div>
      </div>
    </div>
  )
}
