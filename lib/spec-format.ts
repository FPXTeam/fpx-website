export function parseSize(size: string): { width: string; thickness: string } {
  const match = String(size || "").trim().match(/^(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)/i);
  return { width: match?.[1] || "", thickness: match?.[2] || "" };
}

export function formatSize(width: string, thickness: string): string {
  const w = String(width || "").trim();
  const t = String(thickness || "").trim();
  return w && t ? `${w}x${t}` : "";
}

export function formatTreatment(choice: string, type = "", preservative = ""): string {
  if (choice === "Untreated") return "Untreated";
  if (choice !== "Treated") return "Not sure yet";
  const hazard = type && type !== "Not sure" ? type : "";
  const finish = preservative && preservative !== "Not sure" ? preservative : "";
  return [hazard, finish].filter(Boolean).join(" ") || "Treated";
}

export function unitLabel(unit: string, quantity: string | number): string {
  const one = Number(quantity) === 1;
  if (unit === "Packets") return one ? "Packet" : "Packets";
  if (unit === "Pieces") return one ? "Piece" : "Pieces";
  if (unit === "Loads") return one ? "Load" : "Loads";
  if (unit === "LM" || unit === "Lengths" || unit === "Length") return one ? "Length" : "Lengths";
  return unit;
}

export function treatmentFieldsVisible(choice: string): boolean {
  return choice === "Treated";
}
