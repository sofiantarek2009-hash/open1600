import { Compass, ExternalLink, Github, Mail, ShieldAlert } from "lucide-react";
import { FREE_SAT_RESOURCES } from "../engine/studyGuidesData";

export function ResourcesView() {
  const categories = Array.from(new Set(FREE_SAT_RESOURCES.map((r) => r.category)));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <header className="card">
        <h1 className="page-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Compass size={20} /> Free SAT Resources &amp; Project Info
        </h1>
        <p className="page-subtitle">
          Every essential official and community tool you need alongside Open1600 to reach 1580–1600 without paying for prep courses.
        </p>
      </header>

      {categories.map((cat) => (
        <section key={cat} className="card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <h2 style={{ margin: 0, fontSize: "1.02rem" }}>{cat}</h2>
          <div className="grid-2">
            {FREE_SAT_RESOURCES.filter((r) => r.category === cat).map((res) => (
              <a
                key={res.url}
                href={res.url}
                target="_blank"
                rel="noopener noreferrer"
                className="card"
                style={{
                  background: "var(--bg-subtle)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "6px",
                  textDecoration: "none",
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                    <strong style={{ color: "var(--brand-primary)", fontSize: "0.92rem", display: "inline-flex", alignItems: "center", gap: "5px" }}>
                      {res.title} <ExternalLink size={13} />
                    </strong>
                    <span className={`pill ${res.cost === "Free" ? "pill-easy" : "pill"}`}>{res.cost}</span>
                  </div>
                  <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                    {res.why_useful}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </section>
      ))}

      <section className="grid-2">
        <article className="card" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <h2 style={{ margin: 0, fontSize: "1.02rem" }}>About Open1600 &amp; Contact</h2>
          <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--text-secondary)" }}>
            Built and open-sourced under the MIT License by <strong>Sofian Mousa</strong> so any student can access calibrated adaptive modules, Desmos drills, deep timing diagnostics, and multi-AI study tools for free.
          </p>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "4px" }}>
            <a
              href="https://github.com/sofiantarek2009-hash/open1600"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-sm"
            >
              <Github size={14} /> github.com/sofiantarek2009-hash
            </a>
            <a href="mailto:sofiantarek2009@gmail.com" className="btn btn-sm">
              <Mail size={14} /> sofiantarek2009@gmail.com
            </a>
          </div>
        </article>

        <article className="card" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <h2 style={{ margin: 0, fontSize: "1.02rem", display: "flex", alignItems: "center", gap: "6px" }}>
            <ShieldAlert size={16} color="var(--warning)" /> Trademark &amp; Non-Affiliation Disclaimer
          </h2>
          <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--text-secondary)" }}>
            SAT® and Bluebook™ are trademarks owned by the College Board, which is not affiliated with, and does not endorse, Open1600. Desmos® is a trademark of Desmos Studio PBC. Gemini, ChatGPT, and Claude belong to their respective owners. Users import their own legally obtained official College Board PDFs locally in their browser.
          </p>
        </article>
      </section>
    </div>
  );
}
