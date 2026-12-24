const SINGULAR: Record<string, string> = {
  Packets: "Packet",
  Pieces: "Piece",
  Loads: "Load",
  Lengths: "Length",
};

export function formatQuantity(quantity: unknown, unit: unknown): string {
  const amount = String(quantity ?? "").trim();
  const rawUnit = String(unit ?? "").trim();
  if (!amount && !rawUnit) return "To confirm";
  if (!rawUnit) return amount || "To confirm";
  const numeric = Number(amount);
  const label = numeric === 1 ? (SINGULAR[rawUnit] || rawUnit) : rawUnit;
  return amount ? `${amount} ${label}` : label;
}

export function formatRequestLine(item: {
  name?: string;
  productType?: string;
  profile?: string;
  profileLabel?: string;
  grade?: string;
  treatment?: string;
  dryness?: string;
  finish?: string;
  length?: string;
  lengths?: string;
  quantity?: string | number;
  unit?: string;
  notes?: string;
}): string {
  const name = String(item.name || item.productType || item.profile || "Timber").trim();
  const length = String(item.length || item.lengths || "").trim();
  const dryness = item.dryness && item.dryness !== "Not sure yet" ? item.dryness : "";
  const finish = item.finish && item.finish !== "Not sure yet" ? item.finish : "";
  const parts = [name, item.profile, item.profileLabel, item.grade, item.treatment, dryness, finish, length && length !== "Random lengths" ? length : "Length: not specified", formatQuantity(item.quantity, item.unit), item.notes]
    .map((value) => String(value || "").trim())
    .filter(Boolean);
  return parts.filter((part, index) => part !== parts[index - 1]).join(" | ");
}
