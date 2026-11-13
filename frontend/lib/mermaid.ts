/** Mermaid source clean-up shared by the diagram renderer. */

/**
 * Sanitize mermaid chart text to prevent syntax errors.
 * - Wraps node labels containing special chars in quotes
 * - Removes problematic Unicode that mermaid can't handle
 */
export function sanitizeChart(raw: string): string {
  let chart = raw.trim();

  // Replace common problematic patterns:
  // - Smart quotes → regular quotes
  chart = chart.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'");
  // - Em/en dashes → regular dashes
  chart = chart.replace(/[\u2013\u2014]/g, "-");
  // - Ellipsis → three dots
  chart = chart.replace(/\u2026/g, "...");

  // Labels wrapped in single quotes (SRC['Sources']) render the quotes literally
  chart = chart.replace(/\[\s*'([^'\]\n]*)'\s*\]/g, '["$1"]');
  chart = chart.replace(/\["'([^"\n]*)'"\]/g, '["$1"]');

  chart = layoutStages(chart);

  // For flowcharts: wrap labels with accented characters in quotes
  // Match patterns like A[some label] or A(some label) or A{some label}
  chart = chart.replace(
    /(\w+)([\[\(\{])([^\]\)\}]*[àâäéèêëïîôùûüÿçœæÀÂÄÉÈÊËÏÎÔÙÛÜŸÇŒÆ][^\]\)\}]*)([\]\)\}])/g,
    (match, id, open, label, close) => {
      if (/^\s*"/.test(label)) return match;
      const cleanLabel = label.replace(/"/g, "'");
      return `${id}${open}"${cleanLabel}"${close}`;
    }
  );

  return chart;
}

/**
 * Keep stage-based architecture diagrams readable at chat width (measured on a 6-stage chart):
 * - left-to-right stages with side-by-side components: 3465×169, unreadable strip;
 * - left-to-right stages with stacked components: 2153×348, still tiny text;
 * - top-to-bottom stages, one row of components each: 725×1112, full-size text.
 * Inside a subgraph, unconnected nodes share a rank, so the subgraph direction must match
 * the outer one (LR stacks them vertically, TB lines them up on a row).
 */
const MAX_LR_STAGES = 3;

function layoutStages(chart: string): string {
  const lines = chart.split("\n");
  const header = lines[0]?.match(/^(\s*(?:graph|flowchart)\s+)(LR|RL|TB|TD|BT)\b/);
  if (!header) return chart;
  const stageCount = lines.filter((l) => /^\s*subgraph\b/.test(l)).length;
  if (stageCount === 0) return chart;

  const horizontal = header[2] === "LR" || header[2] === "RL";
  const outer = horizontal && stageCount > MAX_LR_STAGES ? "TB" : header[2];
  const inner = outer === "LR" || outer === "RL" ? "LR" : "TB";

  const out = [lines[0].replace(header[0], `${header[1]}${outer}`)];
  let depth = 0;
  lines.slice(1).forEach((line, idx) => {
    if (depth > 0 && /^\s*direction\s+\w+/.test(line)) {
      out.push(line.replace(/direction\s+\w+/, `direction ${inner}`));
      return;
    }
    out.push(line);
    if (/^\s*subgraph\b/.test(line)) {
      depth++;
      const next = lines.slice(idx + 2).find((l) => l.trim() !== "") ?? "";
      if (!/^\s*direction\b/.test(next)) {
        const indent = (line.match(/^\s*/)?.[0] ?? "") + "  ";
        out.push(`${indent}direction ${inner}`);
      }
    } else if (/^\s*end\s*$/.test(line)) {
      depth = Math.max(0, depth - 1);
    }
  });
  return out.join("\n");
}
