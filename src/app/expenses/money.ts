// Money helpers for expenses. Receipts have cents, so expenses are stored as whole cents.

// What she typed → whole cents: "12.5" → 1250, "$34.99" → 3499.
// Anything else (letters, 3 decimals, $0) → null
export function toCents(typed: string): number | null {
  const text = typed.replace(/[$,\s]/g, ""); // drop "$", commas and spaces
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null; // digits, then up to 2 cents digits
  const [whole, cents = ""] = text.split(".");
  const total = Number(whole) * 100 + Number(cents.padEnd(2, "0")); // "5" → "50"
  return total > 0 ? total : null;
}

// Whole cents → dollars for the screen: 1250 → "$12.50"
export function dollars(cents: number) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}
