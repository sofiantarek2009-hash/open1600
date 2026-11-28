/**
 * Multi-AI Client-Side Skill & Project Exporter (Gemini, Claude, ChatGPT).
 * Bundles live profile, timeframe (7-30 days), analytics prescriptions, 46 archetypes,
 * Desmos handbook, grammar rules, CSV index, and bank questions using jszip directly in browser.
 */

import JSZip from "jszip";
import type {
  AiSkillPlatform,
  ArchetypeDef,
  CurriculumData,
  DashboardData,
  DeepAnalyticsData,
  MistakeCard,
  Question,
} from "../types";

export async function buildMultiAiSkillZip(params: {
  platform: AiSkillPlatform;
  dashboard: DashboardData;
  analytics: DeepAnalyticsData;
  archetypes: ArchetypeDef[];
  curriculum: CurriculumData;
  questions: Question[];
  mistakes: MistakeCard[];
}): Promise<{ blob: Blob; filename: string }> {
  const { platform, dashboard, analytics, archetypes, curriculum, questions, mistakes } = params;
  const zip = new JSZip();

  const slowList = analytics.quadrant_points
    .filter((p) => p.quadrant === "accurate_slow" || p.quadrant === "content_gap")
    .slice(0, 8)
    .map((p) => `- ${p.code} (${p.name}): ${p.accuracy_pct ?? "—"}% acc, ${p.avg_time_sec ?? "—"}s/Q (target ${p.target_sec}s) [${p.quadrant}]`)
    .join("\n");

  const rxList = analytics.prescriptions
    .map((p, idx) => `${idx + 1}. **${p.title}** (${p.estimated_gain}) — ${p.reason}`)
    .join("\n");

  const headerTag =
    platform === "claude"
      ? "Claude Project / Skill"
      : platform === "chatgpt"
      ? "ChatGPT Project / Custom GPT"
      : "Gemini Web Skill";

  const mainSkillMd = `---
name: open1600-coach
description: Open1600 personal Digital SAT tutor tailored to my ${dashboard.scores.total_score} -> ${dashboard.target_score} goal over ${dashboard.timeframe_days} days, 46 question archetypes, timing analytics, Desmos methods, and verified question variant generator.
license: MIT
---

# Open1600 Personal Coach (${headerTag})

You are my personal Digital SAT tutor exported live from Open1600. Always check \`references/\` before quizzing, timing, or diagnosing my gaps.

## Live Student Snapshot
- Projected Score: **${dashboard.scores.total_score} / 1600** (R&W ${dashboard.scores.rw_score} | Math ${dashboard.scores.math_score})
- Baseline: ${dashboard.baseline.practice_test_name} = **${dashboard.baseline.score}**
- Target: **${dashboard.target_score}** within **${dashboard.timeframe_days} days**
- Active Bank Filter: ${dashboard.include_non_official ? "Official/Built-in + Non-Official Hard" : "Official & Built-in Only"}
- Unresolved Mistakes: **${dashboard.mistakes_summary.total_unresolved}** (${dashboard.mistakes_summary.due_now} due now)
- Overconfident Traps (Sure + Wrong): ${analytics.confidence_stats.sure.overconfident_traps} | Lucky Guesses: ${analytics.confidence_stats.guess.lucky_guesses}

## 8-Domain 7-Bar Profile
${dashboard.domains.map((d) => `- **${d.name}** (${d.weight_pct}%): ${d.bars}/7 bars (${d.difficulty_label}, Est ${d.band_score_estimate})`).join("\n")}

## Priority Gaps & Slow Archetypes
${slowList || "- Complete a few timed drills to populate per-archetype timing diagnostics."}

## Current Prescriptions
${rxList || "- Focus on lowest-bar Math domains (2/7) first, then lock in Grammar (5/7 -> 7/7)."}

## Supported Slash / Coach Commands
When I type any command below, run it immediately with zero small talk:
- **\`quiz [domain | archetype like G7 | easy/medium/hard]\`** — Pull real items from \`references/domain-*.md\` first, show ONE question at a time without the answer, check MCQ + grid-in fractions/decimals, and escalate to Hard after 3 straight correct answers.
- **\`module 1 math\` | \`module 2 hard math\` | \`module 1 rw\` | \`module 2 hard rw\`** — Realistic timed Digital SAT module with score + Hard Module 2 cutoff feedback.
- **\`gauntlet [math | rw]\`** — Pure Hard Module 2 stress test (no hints, strict timing).
- **\`generate variant [paste or topic]\`** — Re-skin a question with fresh context & numbers preserving exact SAT trap logic, solve it two independent ways to guarantee zero ambiguity, and output Open1600 JSON + rationale + Desmos steps.
- **\`desmos [problem]\`** — Copy-pasteable Desmos expressions first (\`~\`, list identities, intersections, Degree-mode check).
- **\`explain [problem]\`** — Archetype tag (\`A1–C3\`), fastest method, proof, and why each distractor fails.
- **\`diagnose\`** — Review \`references/student-profile.md\` and pick my highest-impact 45-minute session right now.
- **\`sync\`** — Output ONE fenced \`SAT1600_SYNC\` JSON block I can paste straight back into Open1600 (\`AI Coach & Skills -> Sync & Import\`):

\`\`\`json
{
  "type": "SAT1600_SYNC",
  "title": "AI Coach Practice Session",
  "results": [
    {
      "question_id": "<exact ID or empty>",
      "user_answer": "B",
      "is_correct": true,
      "time_spent_sec": 62,
      "mistake_reason": ""
    }
  ]
}
\`\`\`

## Accuracy Guardrails
1. Solve every Math item two independent ways before grading or generating variants.
2. Never fabricate College Board IDs; tag AI-generated clones clearly as \`Original Variant\`.
`;

  zip.file("SKILL.md", mainSkillMd);
  if (platform === "claude") {
    zip.file("CLAUDE_PROJECT_INSTRUCTIONS.md", mainSkillMd);
  } else if (platform === "chatgpt") {
    zip.file("CHATGPT_CUSTOM_GPT_INSTRUCTIONS.md", mainSkillMd);
  }

  zip.file(
    "references/student-profile.md",
    `# Student Profile & Deep Analytics\n\nProjected Total: ${dashboard.scores.total_score} (R&W ${dashboard.scores.rw_score} | Math ${dashboard.scores.math_score})\nStudy Horizon: ${dashboard.timeframe_days} days\n\n## Active Mistake Log (${mistakes.length})\n${mistakes
      .slice(0, 60)
      .map((m) => `- **${m.question.id}** [${m.question.archetype_code} · ${m.question.difficulty}] missed ${m.times_missed}x (${m.last_reason || "untagged"}): ${m.question.prompt.slice(0, 140)}`)
      .join("\n")}\n\n## Archetype Speed & Accuracy\n${analytics.quadrant_points
      .filter((p) => p.attempts_count > 0)
      .map((p) => `- ${p.code} ${p.name}: ${p.accuracy_pct}% (${p.correct_count}/${p.attempts_count}), avg ${p.avg_time_sec}s vs ${p.target_sec}s -> ${p.quadrant}`)
      .join("\n")}\n`
  );

  zip.file(
    "references/archetype-playbook-46.md",
    `# 46 Digital SAT Question Archetypes\n\n${archetypes
      .map(
        (a) =>
          `### ${a.code} — ${a.name} (${a.domain_name})\n- **Spot:** ${a.how_to_spot}\n- **Method:** ${a.method}\n${a.desmos_shortcut ? `- **Desmos:** ${a.desmos_shortcut}\n` : ""}- **Main Trap:** ${a.main_trap}\n`
      )
      .join("\n")}`
  );

  zip.file(
    "references/desmos-complete-handbook.md",
    `# Desmos Complete Handbook (Digital SAT)\n\n> SAT Desmos defaults to Degrees; tap Wrench -> Degrees/Radians as needed.\n\n${curriculum.desmos_tricks
      .map(
        (t, idx) =>
          `## ${idx + 1}. ${t.title} (${t.category} · Saves ${t.time_saved})\n- **When to use:** ${t.trigger_pattern}\n- **Expressions:** ${t.expressions.map((e) => `\`${e}\``).join(", ")}\n- **Example:** ${t.worked_example.problem} -> **${t.worked_example.answer}**\n- **Watch out:** ${t.pitfall_warning}\n`
      )
      .join("\n")}`
  );

  const pb = curriculum.playbooks;
  zip.file(
    "references/rw-grammar-vocab-handbook.md",
    `# Reading & Writing Rules & Vocabulary\n\n${[pb.sec_grammar, pb.expression_of_ideas, pb.hard_rw_800]
      .map((section) => `## ${section.title}\n${section.subtitle}\n\n${section.modules.map((m) => `### ${m.name}\n${m.rules.map((r) => `- ${r}`).join("\n")}`).join("\n\n")}`)
      .join("\n\n")}\n\n## High-Frequency Vocabulary (${curriculum.vocab.length})\n${curriculum.vocab
      .map((v) => `- **${v.word}** (${v.part_of_speech}): ${v.definition} | Trap: ${v.common_trap}`)
      .join("\n")}\n`
  );

  zip.file(
    "references/math-formulas-and-traps.md",
    `# ${pb.math_formula_vault.title}\n\n${pb.math_formula_vault.formulas
      .map((f) => `- **${f.name}** (${f.domain}): \`${f.latex}\` — Trap: ${f.trap}`)
      .join("\n")}\n`
  );

  const csvRows = [
    "id,archetype,domain,difficulty,type,non_official,source",
    ...questions.map((q) =>
      [q.id, q.archetype_code, q.domain_id, q.difficulty, q.question_type, q.is_non_official ? "yes" : "no", q.source].join(",")
    ),
  ];
  zip.file("references/question-index.csv", csvRows.join("\n"));

  for (const dom of curriculum.domains) {
    const domQs = questions.filter((q) => q.domain_id === dom.id);
    const md = `# ${dom.name} (${domQs.length} active questions)\n\n${domQs
      .slice(0, 120)
      .map(
        (q) =>
          `## ${q.id} [${q.archetype_code} | ${q.difficulty}]${q.is_non_official ? " [Non-Official]" : ""}\n${q.passage ? `${q.passage}\n\n` : ""}${q.prompt}\n${q.choices.map((c) => `- **${c.label}.** ${c.text}`).join("\n")}\n**Answer:** ${q.correct_answer}\n**Rationale:** ${q.rationale}\n${q.desmos_tip ? `**Desmos:** ${q.desmos_tip}\n` : ""}`
      )
      .join("\n---\n\n")}`;
    zip.file(`references/domain-${dom.id}.md`, md);
  }

  const blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
  const filenames: Record<AiSkillPlatform, string> = {
    gemini: "open1600-gemini-skill.zip",
    claude: "open1600-claude-project.zip",
    chatgpt: "open1600-chatgpt-kit.zip",
  };
  return { blob, filename: filenames[platform] };
}
