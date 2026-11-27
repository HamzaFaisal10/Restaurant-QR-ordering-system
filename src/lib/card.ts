/**
 * TableTap's built-in checkout. No card network is contacted. The card number is checked in the
 * guest's browser and never sent to the server: only the brand and last four digits are. Only the published sample card number
 * 4242 4242 4242 4242 is accepted, so no real card can ever be charged or captured here.
 * Swap this module for Stripe Checkout when a venue has live payment keys.
 */
export const SAMPLE_CARD = "4242424242424242";

export function cardBrand(num: string) {
  const n = num.replace(/\D/g, "");
  if (/^4/.test(n)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(n)) return "Mastercard";
  if (/^3[47]/.test(n)) return "Amex";
  return "Card";
}

export function luhn(num: string) {
  const n = num.replace(/\D/g, "");
  let sum = 0;
  let dbl = false;
  for (let i = n.length - 1; i >= 0; i--) {
    let d = Number(n[i]);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return n.length >= 12 && sum % 10 === 0;
}

export function checkCard(number: string, exp: string, cvc: string): { ok: true } | { ok: false; message: string; field: string } {
  const n = number.replace(/\D/g, "");
  if (!luhn(n)) return { ok: false, message: "That card number doesn't look right.", field: "number" };
  const m = exp.match(/^\s*(\d{1,2})\s*\/\s*(\d{2})\s*$/);
  if (!m) return { ok: false, message: "Enter the expiry as MM / YY.", field: "exp" };
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  const now = new Date();
  if (month < 1 || month > 12 || year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1))
    return { ok: false, message: "This card has expired.", field: "exp" };
  if (!/^\d{3,4}$/.test(cvc.trim())) return { ok: false, message: "Enter the 3-digit security code.", field: "cvc" };
  if (n !== SAMPLE_CARD)
    return {
      ok: false,
      message: "Your card was declined. No charge was made. Use 4242 4242 4242 4242 to complete checkout.",
      field: "number",
    };
  return { ok: true };
}
