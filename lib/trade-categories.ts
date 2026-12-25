export type TradeCategory = {
  id: string;
  name: string;
  type: "Category" | "End Use";
  sorting: number | null;
};

export const MANUFACTURING_CATEGORY_ID = "recUXfW8kDqplQfGX";

export const TRADE_CATEGORIES: TradeCategory[] = [
  { id: "recUXfW8kDqplQfGX", name: "Manufacturing Grades", type: "Category", sorting: 3 },
  { id: "recBZUeJBcYJVJd4d", name: "Structural (Stress Graded)", type: "Category", sorting: 5 },
  { id: "recRkQGH44OakERvd", name: "Retaining", type: "Category", sorting: 6 },
  { id: "recP2TX1Y3nrqx5wX", name: "Posts", type: "Category", sorting: 7 },
  { id: "recR0Rtm3bul50Clo", name: "Decking", type: "End Use", sorting: 8 },
  { id: "rec64FMiy69Ki8x5s", name: "Rails", type: "Category", sorting: 9 },
  { id: "recWHi3OzsBKVru42", name: "Palings", type: "Category", sorting: 10 },
  { id: "recooQcbCktBh8rJA", name: "Fencing", type: "End Use", sorting: 11 },
  { id: "recm7ueQOjxxQbM3F", name: "Pegs", type: "Category", sorting: 12 },
  { id: "recQQ4dWwJ3dKKQgn", name: "Ceiling Batten", type: "End Use", sorting: 13 },
  { id: "reco8HmOCVynmQtdP", name: "Dunnage", type: "End Use", sorting: 15 },
  { id: "recEs4prXbBP8FQs4", name: "House Piles", type: "End Use", sorting: 16 },
  { id: "recLrpuwdxsB83SmU", name: "Roundwood", type: "Category", sorting: 16 },
  { id: "rec7uV8ogo92OTqQB", name: "Sleepers, Squares and Beams", type: "End Use", sorting: 17 },
  { id: "rec7UIVl2Nlssktk9", name: "Balustrades", type: "End Use", sorting: 20 },
  { id: "recW5w8HilkoOMDsY", name: "Screening", type: "Category", sorting: 22 },
  { id: "recgi4KQgqvXDyp01", name: "Trellis Batten", type: "End Use", sorting: 24 },
  { id: "rec2LbnxenJ7yddnY", name: "Mouldings", type: "Category", sorting: 25 },
  { id: "recM0PN6NQfDJvQlf", name: "Fascia", type: "Category", sorting: 26 },
  { id: "recQB5PDtMiVB9QLV", name: "Weatherboard", type: "Category", sorting: 27 },
  { id: "recnOUIy2AOU7E1LE", name: "Scaffolding Timber", type: "Category", sorting: null },
];

export function visibleTradeCategories(companyTypes: string[]): TradeCategory[] {
  if (!companyTypes.length) return [];
  const hasProcessor = companyTypes.includes("Wood Processor");
  const hasOtherCompanyType = companyTypes.some((type) => type !== "Wood Processor" && type !== "Importer");
  if (hasProcessor && !hasOtherCompanyType) {
    return TRADE_CATEGORIES.filter((category) => category.id === MANUFACTURING_CATEGORY_ID);
  }
  if (hasProcessor) return TRADE_CATEGORIES;
  return TRADE_CATEGORIES.filter((category) => category.id !== MANUFACTURING_CATEGORY_ID);
}

export function categoryIdsFromValues(values: unknown): string[] {
  const list = Array.isArray(values) ? values : [];
  const ids = new Set(TRADE_CATEGORIES.map((category) => category.id));
  const byName = new Map(TRADE_CATEGORIES.map((category) => [category.name, category.id]));
  byName.set("Kickboards", "recnOUIy2AOU7E1LE");
  return list
    .map((value) => String(value || "").trim())
    .map((value) => (ids.has(value) ? value : byName.get(value) || ""))
    .filter(Boolean);
}
