import { MathText } from "./MathText";

interface OfficialFormulaSheetProps {
  compact?: boolean;
}

/**
 * Exact Digital SAT Math Reference Sheet provided inside College Board's Bluebook app.
 * Contains SOLELY the official figures, volume/area formulas, and angle/arc facts given
 * on test day — no non-official formulas mixed in.
 */
export function OfficialFormulaSheet({ compact = false }: OfficialFormulaSheetProps) {
  const cardStyle = {
    padding: compact ? "12px" : "14px 16px",
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    justifyContent: "space-between",
    gap: "8px",
    background: "var(--bg-surface)",
    border: "1px solid var(--border-subtle)",
    borderRadius: "var(--radius-md)",
    textAlign: "center" as const,
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: compact ? "14px" : "18px" }}>
      {!compact && (
        <header className="card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
            <div>
              <span className="pill pill-blue">College Board Bluebook Reference</span>
              <h1 className="page-title" style={{ marginTop: "6px" }}>
                Official Digital SAT Math Formula Sheet
              </h1>
              <p className="page-subtitle">
                Everything below — and <strong>only</strong> what is shown below — is given inside Bluebook&apos;s Reference popup during every Math module.
              </p>
            </div>
          </div>
        </header>
      )}

      {/* Row 1: 2D Geometry & Right Triangles */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
          gap: compact ? "10px" : "14px",
        }}
      >
        {/* Circle */}
        <article style={cardStyle}>
          <svg viewBox="0 0 130 96" width="124" height="88" aria-label="Circle with radius r">
            <circle cx="65" cy="48" r="36" fill="none" stroke="currentColor" strokeWidth="2" />
            <circle cx="65" cy="48" r="2.6" fill="currentColor" />
            <line x1="65" y1="48" x2="96" y2="29" stroke="var(--brand-primary)" strokeWidth="2" />
            <text x="80" y="34" fill="var(--brand-primary)" fontSize="13" fontStyle="italic" fontWeight="700">
              r
            </text>
          </svg>
          <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>Circle</div>
          <div style={{ fontSize: "0.9rem" }}>
            <MathText text={"$A = \\pi r^2$\n$C = 2\\pi r$"} />
          </div>
        </article>

        {/* Rectangle */}
        <article style={cardStyle}>
          <svg viewBox="0 0 130 96" width="124" height="88" aria-label="Rectangle with length l and width w">
            <rect x="20" y="22" width="84" height="50" fill="none" stroke="currentColor" strokeWidth="2" />
            <text x="60" y="86" fill="var(--brand-primary)" fontSize="13" fontStyle="italic" fontWeight="700">
              ℓ
            </text>
            <text x="109" y="51" fill="var(--brand-primary)" fontSize="13" fontStyle="italic" fontWeight="700">
              w
            </text>
          </svg>
          <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>Rectangle</div>
          <div style={{ fontSize: "0.9rem" }}>
            <MathText text={"$A = \\ell w$"} />
          </div>
        </article>

        {/* Triangle */}
        <article style={cardStyle}>
          <svg viewBox="0 0 130 96" width="124" height="88" aria-label="Triangle with base b and height h">
            <polygon points="16,74 114,74 72,18" fill="none" stroke="currentColor" strokeWidth="2" />
            <line x1="72" y1="18" x2="72" y2="74" stroke="var(--brand-primary)" strokeWidth="1.6" strokeDasharray="4,3" />
            <polyline points="72,66 80,66 80,74" fill="none" stroke="var(--brand-primary)" strokeWidth="1.4" />
            <text x="61" y="51" fill="var(--brand-primary)" fontSize="13" fontStyle="italic" fontWeight="700">
              h
            </text>
            <text x="63" y="90" fill="currentColor" fontSize="13" fontStyle="italic" fontWeight="700">
              b
            </text>
          </svg>
          <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>Triangle</div>
          <div style={{ fontSize: "0.9rem" }}>
            <MathText text={"$A = \\frac{1}{2}bh$"} />
          </div>
        </article>

        {/* Right Triangle (Pythagorean) */}
        <article style={cardStyle}>
          <svg viewBox="0 0 130 96" width="124" height="88" aria-label="Right triangle with legs a, b and hypotenuse c">
            <polygon points="24,74 106,74 24,20" fill="none" stroke="currentColor" strokeWidth="2" />
            <polyline points="24,64 34,64 34,74" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <text x="12" y="51" fill="var(--brand-primary)" fontSize="13" fontStyle="italic" fontWeight="700">
              a
            </text>
            <text x="63" y="89" fill="var(--brand-primary)" fontSize="13" fontStyle="italic" fontWeight="700">
              b
            </text>
            <text x="69" y="42" fill="var(--brand-primary)" fontSize="13" fontStyle="italic" fontWeight="700">
              c
            </text>
          </svg>
          <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>Pythagorean Theorem</div>
          <div style={{ fontSize: "0.9rem" }}>
            <MathText text={"$c^2 = a^2 + b^2$"} />
          </div>
        </article>

        {/* 30-60-90 Special Right Triangle */}
        <article style={cardStyle}>
          <svg viewBox="0 0 140 96" width="132" height="88" aria-label="30-60-90 special right triangle">
            <polygon points="24,74 114,74 24,22" fill="none" stroke="currentColor" strokeWidth="2" />
            <polyline points="24,64 34,64 34,74" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <text x="12" y="51" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              x
            </text>
            <text x="56" y="90" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              x√3
            </text>
            <text x="72" y="42" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              2x
            </text>
            <text x="27" y="42" fill="currentColor" fontSize="10" fontWeight="600">
              60°
            </text>
            <text x="80" y="70" fill="currentColor" fontSize="10" fontWeight="600">
              30°
            </text>
          </svg>
          <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>Special Right Triangle</div>
          <div style={{ fontSize: "0.86rem" }}>
            <MathText text={"$30^\\circ\\text{–}60^\\circ\\text{–}90^\\circ$"} />
          </div>
        </article>

        {/* 45-45-90 Special Right Triangle */}
        <article style={cardStyle}>
          <svg viewBox="0 0 130 96" width="124" height="88" aria-label="45-45-90 special right triangle">
            <polygon points="28,74 96,74 28,20" fill="none" stroke="currentColor" strokeWidth="2" />
            <polyline points="28,64 38,64 38,74" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <text x="15" y="51" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              s
            </text>
            <text x="60" y="90" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              s
            </text>
            <text x="65" y="42" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              s√2
            </text>
            <text x="31" y="40" fill="currentColor" fontSize="10" fontWeight="600">
              45°
            </text>
            <text x="67" y="70" fill="currentColor" fontSize="10" fontWeight="600">
              45°
            </text>
          </svg>
          <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>Special Right Triangle</div>
          <div style={{ fontSize: "0.86rem" }}>
            <MathText text={"$45^\\circ\\text{–}45^\\circ\\text{–}90^\\circ$"} />
          </div>
        </article>
      </div>

      {/* Row 2: 3D Solids Volumes */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
          gap: compact ? "10px" : "14px",
        }}
      >
        {/* Rectangular Prism */}
        <article style={cardStyle}>
          <svg viewBox="0 0 130 96" width="124" height="88" aria-label="Rectangular prism">
            <rect x="20" y="34" width="66" height="42" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <polyline points="20,34 40,18 106,18 86,34" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <polyline points="106,18 106,60 86,76" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <text x="50" y="90" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              ℓ
            </text>
            <text x="99" y="74" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              w
            </text>
            <text x="110" y="42" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              h
            </text>
          </svg>
          <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>Rectangular Prism</div>
          <div style={{ fontSize: "0.9rem" }}>
            <MathText text={"$V = \\ell w h$"} />
          </div>
        </article>

        {/* Cylinder */}
        <article style={cardStyle}>
          <svg viewBox="0 0 130 96" width="124" height="88" aria-label="Right circular cylinder">
            <ellipse cx="62" cy="24" rx="30" ry="10" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M32,24 L32,68 A30,10 0 0,0 92,68 L92,24" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M32,68 A30,10 0 0,1 92,68" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3,3" />
            <line x1="62" y1="24" x2="92" y2="24" stroke="var(--brand-primary)" strokeWidth="1.8" />
            <text x="74" y="20" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              r
            </text>
            <text x="98" y="50" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              h
            </text>
          </svg>
          <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>Cylinder</div>
          <div style={{ fontSize: "0.9rem" }}>
            <MathText text={"$V = \\pi r^2 h$"} />
          </div>
        </article>

        {/* Sphere */}
        <article style={cardStyle}>
          <svg viewBox="0 0 130 96" width="124" height="88" aria-label="Sphere with radius r">
            <circle cx="65" cy="48" r="32" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <ellipse cx="65" cy="48" rx="32" ry="11" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="4,3" />
            <circle cx="65" cy="48" r="2.4" fill="currentColor" />
            <line x1="65" y1="48" x2="92" y2="31" stroke="var(--brand-primary)" strokeWidth="1.8" />
            <text x="78" y="36" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              r
            </text>
          </svg>
          <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>Sphere</div>
          <div style={{ fontSize: "0.9rem" }}>
            <MathText text={"$V = \\frac{4}{3}\\pi r^3$"} />
          </div>
        </article>

        {/* Cone */}
        <article style={cardStyle}>
          <svg viewBox="0 0 130 96" width="124" height="88" aria-label="Right circular cone">
            <ellipse cx="65" cy="70" rx="30" ry="10" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <line x1="35" y1="70" x2="65" y2="16" stroke="currentColor" strokeWidth="1.8" />
            <line x1="95" y1="70" x2="65" y2="16" stroke="currentColor" strokeWidth="1.8" />
            <line x1="65" y1="16" x2="65" y2="70" stroke="var(--brand-primary)" strokeWidth="1.6" strokeDasharray="3,3" />
            <line x1="65" y1="70" x2="95" y2="70" stroke="var(--brand-primary)" strokeWidth="1.8" />
            <text x="55" y="48" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              h
            </text>
            <text x="77" y="66" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              r
            </text>
          </svg>
          <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>Cone</div>
          <div style={{ fontSize: "0.9rem" }}>
            <MathText text={"$V = \\frac{1}{3}\\pi r^2 h$"} />
          </div>
        </article>

        {/* Rectangular Pyramid */}
        <article style={cardStyle}>
          <svg viewBox="0 0 130 96" width="124" height="88" aria-label="Rectangular pyramid">
            <polygon points="24,74 78,74 102,58 48,58" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3,3" />
            <polyline points="24,74 78,74 102,58" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <line x1="63" y1="16" x2="24" y2="74" stroke="currentColor" strokeWidth="1.8" />
            <line x1="63" y1="16" x2="78" y2="74" stroke="currentColor" strokeWidth="1.8" />
            <line x1="63" y1="16" x2="102" y2="58" stroke="currentColor" strokeWidth="1.8" />
            <line x1="63" y1="16" x2="63" y2="66" stroke="var(--brand-primary)" strokeWidth="1.6" strokeDasharray="3,3" />
            <text x="54" y="46" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              h
            </text>
            <text x="48" y="88" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              ℓ
            </text>
            <text x="94" y="72" fill="var(--brand-primary)" fontSize="12" fontStyle="italic" fontWeight="700">
              w
            </text>
          </svg>
          <div style={{ fontWeight: 700, fontSize: "0.84rem" }}>Pyramid</div>
          <div style={{ fontSize: "0.9rem" }}>
            <MathText text={"$V = \\frac{1}{3}\\ell w h$"} />
          </div>
        </article>
      </div>

      {/* Exact Official Text Facts */}
      <div
        className="card"
        style={{
          background: "var(--bg-subtle)",
          padding: compact ? "10px 14px" : "14px 16px",
          fontSize: "0.88rem",
        }}
      >
        <ul style={{ margin: 0, paddingLeft: "18px", display: "flex", flexDirection: "column", gap: "6px" }}>
          <li>
            The number of degrees of arc in a circle is <strong>360</strong>.
          </li>
          <li>
            The number of radians of arc in a circle is <MathText text={"$2\\pi$"} />.
          </li>
          <li>
            The sum of the measures in degrees of the angles of a triangle is <strong>180</strong>.
          </li>
        </ul>
      </div>
    </div>
  );
}
