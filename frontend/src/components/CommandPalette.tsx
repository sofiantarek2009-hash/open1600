import { ArrowRight, Command, Search } from "lucide-react";
import { useEffect, useState } from "react";
import type { AppView, ArchetypeDef, DesmosTrick } from "../types";
import { GLOSSARY_TERMS } from "../engine/manualData";
import { STUDY_GUIDES } from "../engine/studyGuidesData";
import { ModalDialog } from "./ModalDialog";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  archetypes: ArchetypeDef[];
  desmosTricks: DesmosTrick[];
  onNavigate: (view: AppView, extra?: { playbookTab?: string }) => void;
  onStartDrill: (opts: Record<string, unknown>) => void;
  onOpenSettings: () => void;
}

interface PaletteEntry {
  id: string;
  group: string;
  label: string;
  hint: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  archetypes,
  desmosTricks,
  onNavigate,
  onStartDrill,
  onOpenSettings,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  const entries: PaletteEntry[] = [
    {
      id: "act_warmup",
      group: "Quick Actions",
      label: "Start Daily 5-Question Warmup",
      hint: "Mixed priority drill",
      run: () => onStartDrill({ mode: "rapid_drill", domain_ids: ["algebra", "geometry_trig", "standard_english"], limit: 5, title: "Daily 5-Question Warmup" }),
    },
    {
      id: "act_gauntlet",
      group: "Quick Actions",
      label: "Launch 1600 Hard Gauntlet (Hard Only)",
      hint: "0.85x timing • Module 2 rigor",
      run: () => onStartDrill({ mode: "gauntlet", difficulties: ["Hard"], limit: 15, time_pressure: 0.85, title: "Hard 1600 Gauntlet" }),
    },
    {
      id: "act_one_day",
      group: "Quick Actions",
      label: "Open Test Tomorrow (1-Day Official CB Mode)",
      hint: "Upload CB PDFs first • Exclusive CB questions only",
      run: () => onNavigate("one_day"),
    },
    {
      id: "act_formula_sheet",
      group: "Views",
      label: "Open Official CB Math Formula Sheet",
      hint: "Exact formulas given on SAT Bluebook test day",
      run: () => onNavigate("formula_sheet"),
    },
    {
      id: "act_analytics",
      group: "Views",
      label: "Open Simple & Deep Analytics",
      hint: "Quadrant, timing, missing-to-1600",
      run: () => onNavigate("analytics"),
    },
    {
      id: "act_desmos_tricks",
      group: "Views",
      label: "Open Tricks & Full Desmos Guide",
      hint: "Reading (x, y) intersections, ~ regressions, Math & R&W tricks sheet",
      run: () => onNavigate("desmos"),
    },
    {
      id: "act_guides",
      group: "Views",
      label: "Open Study Guides & Top 12 SAT Traps",
      hint: "Concise lessons + checklist",
      run: () => onNavigate("guides"),
    },
    {
      id: "act_manual",
      group: "Views",
      label: "Open How to Use & SAT Glossary",
      hint: "Manual, shortcuts, 40+ clear definitions",
      run: () => onNavigate("manual"),
    },
    ...GLOSSARY_TERMS.map((g) => ({
      id: `gloss_${g.id}`,
      group: `Glossary (${g.category})`,
      label: g.term,
      hint: g.shortDef.slice(0, 95) + (g.shortDef.length > 95 ? "..." : ""),
      run: () => onNavigate("manual"),
    })),
    {
      id: "act_ai",
      group: "Views",
      label: "Open AI Coach, Skills & BYOK Vault",
      hint: "Gemini / Claude / ChatGPT",
      run: () => onNavigate("gemini"),
    },
    {
      id: "act_settings",
      group: "Actions",
      label: "Open Settings & JSON Backup",
      hint: "Baseline, theme, timeframe",
      run: onOpenSettings,
    },
    ...STUDY_GUIDES.map((g) => ({
      id: `guide_${g.id}`,
      group: "Study Guides",
      label: g.title,
      hint: `${g.domain_name} · ${g.target_time}`,
      run: () => onNavigate("guides"),
    })),
    ...desmosTricks.map((t) => ({
      id: `desmos_${t.id}`,
      group: "Desmos Tricks",
      label: t.title,
      hint: `${t.category} · Saves ${t.time_saved}`,
      run: () => onNavigate("desmos"),
    })),
    ...archetypes.map((a) => ({
      id: `arch_${a.code}`,
      group: "46 Archetypes (Drill)",
      label: `${a.code} · ${a.name}`,
      hint: `${a.domain_name} (${a.question_count} Qs)`,
      run: () => onStartDrill({ mode: "archetype_drill", archetype_codes: [a.code], limit: 10, title: `${a.code}: ${a.name}` }),
    })),
  ];

  const q = query.trim().toLowerCase();
  const visible = (
    q
      ? entries.filter((e) => e.label.toLowerCase().includes(q) || e.hint.toLowerCase().includes(q) || e.group.toLowerCase().includes(q))
      : entries
  ).slice(0, 14);

  return (
    <ModalDialog open={open} onClose={onClose} title="Quick Jump (Cmd + K)" width="min(94vw, 620px)">
      <div style={{ display: "flex", alignItems: "center", gap: "8px", position: "relative" }}>
        <Search size={15} style={{ position: "absolute", left: "11px", color: "var(--text-muted)" }} />
        <input
          type="search"
          autoFocus
          className="input"
          style={{ paddingLeft: "34px" }}
          placeholder="Search archetypes (G7, A1), guides, Desmos tricks, analytics..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxHeight: "360px", overflowY: "auto" }}>
        {visible.map((item) => (
          <button
            key={item.id}
            type="button"
            className="btn"
            style={{
              width: "100%",
              height: "auto",
              minHeight: "58px",
              flexShrink: 0,
              whiteSpace: "normal",
              justifyContent: "space-between",
              padding: "9px 12px",
              borderColor: "var(--border-subtle)",
              background: "var(--bg-subtle)",
              textAlign: "left",
            }}
            onClick={() => {
              onClose();
              item.run();
            }}
          >
            <div>
              <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--brand-primary)" }}>{item.group}</div>
              <div style={{ fontSize: "0.86rem", fontWeight: 650 }}>{item.label}</div>
              <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>{item.hint}</div>
            </div>
            <ArrowRight size={14} color="var(--text-muted)" />
          </button>
        ))}
        {visible.length === 0 && (
          <p style={{ textAlign: "center", color: "var(--text-secondary)", fontSize: "0.86rem" }}>
            <Command size={14} style={{ verticalAlign: "middle" }} /> No matching actions found.
          </p>
        )}
      </div>
    </ModalDialog>
  );
}
