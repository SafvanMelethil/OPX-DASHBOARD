import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import logo from "../assets/opxlogo.png"

export default function WelcomePage() {
  const nav = useNavigate()
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setInView(true), 120)
    return () => clearTimeout(t)
  }, [])

  const renderFalling = (text: string, delayBase = 0) => (
    <div className="welcome-line">
      {text.split("").map((c, i) => (
        <span
          key={i}
          className="fall-char"
          style={{ animationDelay: `${delayBase + i * 45}ms` }}
        >
          {c === " " ? "\u00A0" : c}
        </span>
      ))}
    </div>
  )

  return (
    <div className="welcome-clean">
      <div className="welcome-clean-bg" />
      <div className="welcome-clean-noise" />

      <div className="welcome-clean-center">
        <div className={`welcome-clean-hero center ${inView ? "is-in" : ""}`}>
          <div className="welcome-clean-logo big">
            <img src={logo} alt="Warehouse Window" />
          </div>

          <div className="welcome-clean-kicker">WELCOME TO</div>

          <h1 className="welcome-clean-title">
            {renderFalling("UPC", 0)}
            {renderFalling("Fleet & Process Manager", 220)}
          </h1>

          <button
            className="welcome-clean-cta center-btn"
            onClick={() => nav("/login")}
          >
            Continue <span className="arrow">→</span>
          </button>
        </div>

        <div className="welcome-clean-footer">
          Created by <b>Safvan Melethil</b>
        </div>
      </div>
    </div>
  )
}
