import { isValidPhoneNumber, parsePhoneNumber } from 'react-phone-number-input';

/**
 * Validates whether a phone number string is in valid E.164 international format
 * matching its respective country metadata rules.
 */
export function validatePhoneNumber(phone: string | undefined): boolean {
  if (!phone) return false;
  return isValidPhoneNumber(phone);
}

/**
 * Parses an E.164 international phone number into its country code and national number parts.
 */
export function parsePhoneParts(phone: string | undefined) {
  if (!phone) return null;
  try {
    const parsed = parsePhoneNumber(phone);
    if (parsed) {
      return {
        country: parsed.country,
        nationalNumber: parsed.nationalNumber,
        countryCallingCode: parsed.countryCallingCode,
      };
    }
  } catch (error) {
    // Return null if parsing fails
  }
  return null;
}

/**
 * Formats a phone number safely to E.164 standard.
 */
export function formatToE164(phone: string | undefined): string | null {
  if (!phone) return null;
  try {
    const parsed = parsePhoneNumber(phone);
    if (parsed) {
      return parsed.number; // Returns E.164 formatted number (e.g. +918979226642)
    }
  } catch (error) {
    // If not parseable but starts with +, return as-is
    if (phone.startsWith('+')) {
      return phone.replace(/\s+/g, '');
    }
  }
  return null;
}
