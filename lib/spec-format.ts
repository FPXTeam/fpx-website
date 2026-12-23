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
  if (hazard && finish) return `${hazard} ${finish}`;
  if (hazard) return `${hazard} (preservative not specified)`;
  if (finish) return finish;
  return "Treated";
}

export const PROFILE_TYPES = [
  "D4S / Gauged",
  "Tongue and groove (T&G)",
  "TGV (Tongue, groove & V-joint)",
  "Bevel-back weatherboard",
  "Rusticated weatherboard",
  "Shiplap",
  "Decking (ribbed)",
  "Decking (smooth)",
  "Batten / bevelled",
  "Fencing / picket",
  "Other (describe)",
] as const;

export function formatProfileLabel(item: {
  addProfile?: boolean;
  profileType?: string;
  profileDescription?: string;
  finishedWidth?: string;
  finishedThickness?: string;
}): string {
  if (!item.addProfile) return "";
  const type = String(item.profileType || "").trim();
  const description = String(item.profileDescription || "").trim();
  const label = type === "Other (describe)" ? (description || "Other") : type;
  if (!label || label === "Select profile type...") return "";
  const finishedWidth = String(item.finishedWidth || "").trim();
  const finishedThickness = String(item.finishedThickness || "").trim();
  if (Number(finishedWidth) > 0 && Number(finishedThickness) > 0) {
    return `${label} (finished ${finishedWidth}x${finishedThickness} mm)`;
  }
  return label;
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
