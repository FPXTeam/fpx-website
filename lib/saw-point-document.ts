/**
 * Split a Saw Point editorial handoff into publication material and internal
 * working notes. This module NEVER rewrites George's approved article copy.
 * It only chooses which original lines can enter public publishing pipelines.
 */
export type SawPointDocumentParts = {
  article: string;
  suppliedCaption: string;
  excludedHeadings: string[];
  hasInternalNotes: boolean;
  hasSuppliedCaption: boolean;
};

const PRIVATE_LABELS = [
  "Internal review notes",
  "Source log",
  "3 December checks",
  "4 December source audit",
  "For George before publication",
  "Publication handoff · December",
  "January planning · Monday marketing meeting",
  "January planning",
] as const;

function labelOf(line: string): string {
  return line.trim()
    .replace(/^#{1,6}\s*/, "")
    .replace(/^\*{1,2}/, "")
    .replace(/\*{1,2}$/, "")
    .trim();
}
function isCaption(line: string): boolean {
  return /^FPX LinkedIn caption$/i.test(labelOf(line));
}
function isPrivate(line: string): boolean {
  const label = labelOf(line);
  return PRIVATE_LABELS.some(name => label.toLowerCase() === name.toLowerCase()) ||
    /^\d{1,2}\s+[A-Z][a-z]+\s+source audit$/i.test(label) ||
    /^Publication handoff\b/i.test(label) ||
    /^For George before publication\b/i.test(label) ||
    /^January planning\b/i.test(label);
}
function trimOuter(lines: string[]): string {
  let first = 0;
  let last = lines.length;
  while (first < last && !lines[first].trim()) first++;
  while (last > first && !lines[last - 1].trim()) last--;
  return lines.slice(first, last).join("\n");
}

export function splitSawPointDocument(raw: string): SawPointDocumentParts {
  const lines = raw.replace(/\r\n?/g, "\n").replace(/[\u2028\u2029]/g, "\n").split("\n");
  // The first caption or internal-review heading is a hard publication boundary.
  const firstBoundary = lines.findIndex(line => isCaption(line) || isPrivate(line));
  const articleEnd = firstBoundary >= 0 ? firstBoundary : lines.length;
  const articleLines = lines.slice(0, articleEnd);
  // The divider separating the final article from its caption is an editorial
  // document separator, not an article section divider.
  if (firstBoundary >= 0) {
    while (articleLines.length && !articleLines[articleLines.length - 1].trim()) articleLines.pop();
    if (articleLines.length && /^(-{3,}|\*{3,})\s*$/.test(articleLines[articleLines.length - 1].trim())) {
      articleLines.pop();
    }
  }

  let caption = "";
  let hasSuppliedCaption = false;
  if (firstBoundary >= 0 && isCaption(lines[firstBoundary])) {
    hasSuppliedCaption = true;
    const captionEndOffset = lines.slice(firstBoundary + 1).findIndex(isPrivate);
    const captionEnd = captionEndOffset >= 0 ? firstBoundary + 1 + captionEndOffset : lines.length;
    caption = trimOuter(lines.slice(firstBoundary + 1, captionEnd));
  }

  const excludedHeadings = lines
    .filter(isPrivate)
    .map(labelOf)
    .filter((name, index, list) => list.indexOf(name) === index);

  return {
    article: trimOuter(articleLines),
    suppliedCaption: caption,
    excludedHeadings,
    hasInternalNotes: excludedHeadings.length > 0,
    hasSuppliedCaption
  };
}
