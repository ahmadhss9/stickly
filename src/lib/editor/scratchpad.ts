export interface ChecklistItem {
  lineIndex: number;
  checked: boolean;
  text: string;
  indent: string;
  markerStart: number;
  markerEnd: number;
}

export interface MathMatch {
  lineIndex: number;
  lineStart: number;
  lineEnd: number;
  expr: string;
  value: number;
  formatted: string;
  hasResult: boolean;
}

const CHECKLIST_RE = /^(\s*(?:[-*]\s+)?)\[( |x|X)\](?:\s+(.*)|\s*)$/;
const EMPTY_BRACKET_BEFORE_CURSOR_RE = /^(\s*(?:[-*]\s+)?)\[\]$/;

export function parseChecklist(text: string): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  const lines = text.split("\n");
  let offset = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = CHECKLIST_RE.exec(line);
    if (match) {
      const prefix = match[1];
      const mark = match[2];
      const itemText = (match[3] ?? "").trim();
      const markerStart = offset + prefix.length;
      const markerEnd = markerStart + 3;
      items.push({
        lineIndex: i,
        checked: mark === "x" || mark === "X",
        text: itemText,
        indent: prefix,
        markerStart,
        markerEnd,
      });
    }
    offset += line.length + 1;
  }

  return items;
}

export function toggleChecklistLine(text: string, lineIndex: number): string {
  const lines = text.split("\n");
  if (lineIndex < 0 || lineIndex >= lines.length) return text;
  const line = lines[lineIndex];
  const match = CHECKLIST_RE.exec(line);
  if (!match) return text;
  const prefix = match[1];
  const checked = match[2] === "x" || match[2] === "X";
  const tail = line.slice(prefix.length + 3);
  lines[lineIndex] = `${prefix}[${checked ? " " : "x"}]${tail}`;
  return lines.join("\n");
}

export function clearCompletedChecklist(text: string): string {
  const lines = text.split("\n");
  const kept = lines.filter((line) => {
    const match = CHECKLIST_RE.exec(line);
    if (!match) return true;
    return match[2] !== "x" && match[2] !== "X";
  });
  return kept.join("\n");
}

export function findChecklistAtCursor(text: string, cursorPos: number): ChecklistItem | null {
  for (const item of parseChecklist(text)) {
    if (cursorPos >= item.markerStart && cursorPos <= item.markerEnd) {
      return item;
    }
  }
  return null;
}

export function toggleOrPrependChecklistAt(
  text: string,
  cursorPos: number,
): { text: string; cursor: number } {
  const lineStart = cursorPos === 0 ? 0 : text.lastIndexOf("\n", cursorPos - 1) + 1;
  const nextNl = text.indexOf("\n", cursorPos);
  const lineEnd = nextNl === -1 ? text.length : nextNl;
  const line = text.slice(lineStart, lineEnd);

  const match = CHECKLIST_RE.exec(line);
  if (match) {
    const lineIndex = text.slice(0, lineStart).split("\n").length - 1;
    return {
      text: toggleChecklistLine(text, lineIndex),
      cursor: cursorPos,
    };
  }

  const leadingWs = /^(\s*)/.exec(line)?.[1] ?? "";
  const insertAt = lineStart + leadingWs.length;
  const updated = `${text.slice(0, insertAt)}- [ ] ${text.slice(insertAt)}`;
  const nextCursor = cursorPos >= insertAt ? cursorPos + 6 : cursorPos;
  return { text: updated, cursor: nextCursor };
}

export function continueChecklistOnEnter(
  text: string,
  selStart: number,
  selEnd: number,
): { text: string; cursor: number } | null {
  if (selStart !== selEnd) return null;
  const lineStart = selStart === 0 ? 0 : text.lastIndexOf("\n", selStart - 1) + 1;
  const nextNl = text.indexOf("\n", selStart);
  const lineEnd = nextNl === -1 ? text.length : nextNl;
  const line = text.slice(lineStart, lineEnd);

  const match = CHECKLIST_RE.exec(line);
  if (!match) return null;

  const prefix = match[1];
  const markerEndInLine = prefix.length + 3;
  if (selStart - lineStart < markerEndInLine) return null;

  const indent = /^(\s*)/.exec(prefix)?.[1] ?? "";
  const body = match[3] ?? "";
  if (body.trim().length === 0) {
    const updated = `${text.slice(0, lineStart)}${indent}${text.slice(lineEnd)}`;
    return { text: updated, cursor: lineStart + indent.length };
  }

  const bulletPrefix = /^\s*([-*])\s+/.exec(prefix)?.[1] ?? "-";
  const insertion = `\n${indent}${bulletPrefix} [ ] `;
  const updated = `${text.slice(0, selStart)}${insertion}${text.slice(selEnd)}`;
  return { text: updated, cursor: selStart + insertion.length };
}

export function expandEmptyBracketOnSpace(
  text: string,
  selStart: number,
  selEnd: number,
): { text: string; cursor: number } | null {
  if (selStart !== selEnd) return null;
  const lineStart = selStart === 0 ? 0 : text.lastIndexOf("\n", selStart - 1) + 1;
  const beforeCursor = text.slice(lineStart, selStart);
  const match = EMPTY_BRACKET_BEFORE_CURSOR_RE.exec(beforeCursor);
  if (!match) return null;

  const prefix = match[1];
  const indent = /^(\s*)/.exec(prefix)?.[1] ?? "";
  const bullet = /^\s*([-*])\s+$/.exec(prefix)?.[1] ?? "-";
  const replacement = `${indent}${bullet} [ ] `;
  const updated = `${text.slice(0, lineStart)}${replacement}${text.slice(selStart)}`;
  return { text: updated, cursor: lineStart + replacement.length };
}

type Token =
  | { kind: "num"; value: number }
  | { kind: "op"; op: "+" | "-" | "*" | "/" | "^" | "%" }
  | { kind: "lparen" }
  | { kind: "rparen" };

function tokenizeMath(raw: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;

  while (i < raw.length) {
    const ch = raw[i];
    if (ch === " " || ch === "\t") {
      i++;
      continue;
    }
    if (ch === "$" || ch === "\u20B1" || ch === "\u20AC" || ch === "\u00A3" || ch === "\u00A5") {
      const next = raw[i + 1];
      if (!next || !/[0-9.]/.test(next)) return null;
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      let seenDot = false;
      while (i < raw.length) {
        const c = raw[i];
        if (/[0-9]/.test(c)) {
          numStr += c;
          i++;
        } else if (c === "." && !seenDot) {
          seenDot = true;
          numStr += c;
          i++;
        } else if (c === "," && /[0-9]/.test(raw[i + 1] ?? "")) {
          i++;
        } else {
          break;
        }
      }
      if (numStr === "" || numStr === ".") return null;
      const value = Number(numStr);
      if (!Number.isFinite(value)) return null;
      tokens.push({ kind: "num", value });
      continue;
    }
    if (ch === "+" || ch === "-" || ch === "*" || ch === "/" || ch === "^" || ch === "%") {
      tokens.push({ kind: "op", op: ch });
      i++;
      continue;
    }
    if (ch === "\u00D7") {
      tokens.push({ kind: "op", op: "*" });
      i++;
      continue;
    }
    if (ch === "\u00F7") {
      tokens.push({ kind: "op", op: "/" });
      i++;
      continue;
    }
    if (ch === "(") {
      tokens.push({ kind: "lparen" });
      i++;
      continue;
    }
    if (ch === ")") {
      tokens.push({ kind: "rparen" });
      i++;
      continue;
    }
    return null;
  }

  return tokens;
}

interface ParsedTerm {
  value: number;
  isPercent: boolean;
}

export function evaluateExpression(raw: string): number | null {
  if (raw.length > 256) return null;
  const tokens = tokenizeMath(raw.trim());
  if (!tokens || tokens.length === 0) return null;

  // Require an operator so bare numbers with '=' don't trigger.
  const hasOp = tokens.some((t) => t.kind === "op");
  if (!hasOp) return null;

  const MAX_DEPTH = 48;
  let depth = 0;
  let pos = 0;

  function peek(): Token | undefined {
    return tokens![pos];
  }

  function consume(): Token {
    return tokens![pos++];
  }

  function parsePrimary(): ParsedTerm {
    if (++depth > MAX_DEPTH) throw new Error("Expression too deep");
    try {
      const t = peek();
      if (!t) throw new Error("Unexpected end");

      if (t.kind === "op" && (t.op === "+" || t.op === "-")) {
        consume();
        const inner = parsePrimary();
        return {
          value: t.op === "-" ? -inner.value : inner.value,
          isPercent: inner.isPercent,
        };
      }

      let term: ParsedTerm;
      if (t.kind === "num") {
        consume();
        term = { value: t.value, isPercent: false };
      } else if (t.kind === "lparen") {
        consume();
        const value = parseAddSub();
        const close = peek();
        if (!close || close.kind !== "rparen") throw new Error("Missing )");
        consume();
        term = { value, isPercent: false };
      } else {
        throw new Error("Unexpected token");
      }

      while (peek()?.kind === "op" && (peek() as { kind: "op"; op: string }).op === "%") {
        consume();
        term = { value: term.value / 100, isPercent: true };
      }

      return term;
    } finally {
      depth--;
    }
  }

  function parsePower(): ParsedTerm {
    const base = parsePrimary();
    const next = peek();
    if (next?.kind === "op" && next.op === "^") {
      consume();
      const exp = parsePower();
      if (Math.abs(exp.value) > 1000) throw new Error("Exponent out of range");
      const val = Math.pow(base.value, exp.value);
      if (!Number.isFinite(val)) throw new Error("Non-finite");
      return { value: val, isPercent: false };
    }
    return base;
  }

  function parseMulDiv(): ParsedTerm {
    let left = parsePower();
    while (true) {
      const next = peek();
      if (next?.kind === "op" && (next.op === "*" || next.op === "/")) {
        consume();
        const right = parsePower();
        if (next.op === "/" && right.value === 0) throw new Error("Division by zero");
        const val = next.op === "*" ? left.value * right.value : left.value / right.value;
        if (!Number.isFinite(val)) throw new Error("Non-finite");
        left = { value: val, isPercent: false };
      } else {
        break;
      }
    }
    return left;
  }

  function parseAddSub(): number {
    let left = parseMulDiv().value;
    while (true) {
      const next = peek();
      if (next?.kind === "op" && (next.op === "+" || next.op === "-")) {
        consume();
        const right = parseMulDiv();
        const delta = right.isPercent ? left * right.value : right.value;
        left = next.op === "+" ? left + delta : left - delta;
        if (!Number.isFinite(left)) throw new Error("Non-finite");
      } else {
        break;
      }
    }
    return left;
  }

  try {
    const result = parseAddSub();
    if (pos !== tokens.length || !Number.isFinite(result)) return null;
    return result;
  } catch {
    return null;
  }
}

const NUMBER_FORMATTER = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 6,
});

export function formatResult(value: number): string {
  const clean = Math.abs(value) < 1e-12 ? 0 : Number(value.toPrecision(12));
  return NUMBER_FORMATTER.format(clean);
}

function extractExpressionCandidate(lhs: string): string {
  let candidate = lhs;
  const cl = CHECKLIST_RE.exec(candidate);
  if (cl) {
    candidate = cl[3] ?? "";
  } else {
    candidate = candidate.replace(/^\s*[-*]\s+/, "");
  }
  const colonIdx = candidate.lastIndexOf(":");
  if (colonIdx !== -1) {
    candidate = candidate.slice(colonIdx + 1);
  }
  return candidate.trim();
}

export function parseMathLines(text: string): MathMatch[] {
  const matches: MathMatch[] = [];
  const lines = text.split("\n");
  let offset = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const eqIdx = line.lastIndexOf("=");
    if (eqIdx > 0) {
      const prevChar = line[eqIdx - 1];
      const isTrailingEq = /^\s*$/.test(line.slice(eqIdx + 1));
      const isComparison = prevChar === "=" || prevChar === "!" || prevChar === "<" || prevChar === ">";
      if (isTrailingEq && !isComparison) {
        const expr = extractExpressionCandidate(line.slice(0, eqIdx));
        if (expr.length > 0) {
          const value = evaluateExpression(expr);
          if (value !== null) {
            matches.push({
              lineIndex: i,
              lineStart: offset,
              lineEnd: offset + line.length,
              expr,
              value,
              formatted: formatResult(value),
              hasResult: false,
            });
          }
        }
      }
    }
    offset += line.length + 1;
  }

  return matches;
}

export function insertMathResult(
  text: string,
  match: MathMatch,
): { text: string; cursor: number } {
  const line = text.slice(match.lineStart, match.lineEnd);
  const eqOffsetInLine = line.lastIndexOf("=");
  if (eqOffsetInLine === -1) return { text, cursor: match.lineEnd };

  const eqAbs = match.lineStart + eqOffsetInLine;
  const insertStr = ` ${match.formatted}`;
  const updated = `${text.slice(0, eqAbs + 1)}${insertStr}${text.slice(match.lineEnd)}`;
  return {
    text: updated,
    cursor: eqAbs + 1 + insertStr.length,
  };
}
