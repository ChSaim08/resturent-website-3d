/** Urdu and Arabic digits, as typed on an Urdu keyboard. */
const LOCAL_DIGITS = /[\u06f0-\u06f9\u0660-\u0669]/g;

/** Loose on purpose: people write phone numbers in many ways. */
export function isPhone(value: string) {
  const plain = value.replace(LOCAL_DIGITS, (digit) => String(digit.charCodeAt(0) & 0xf));
  const count = plain.replace(/\D/g, "").length;
  return count >= 7 && count <= 15 && !/[^\d\s()+.-]/.test(plain);
}

export const PHONE_HELP = "Enter a phone number with 7 to 15 digits and no letters.";
