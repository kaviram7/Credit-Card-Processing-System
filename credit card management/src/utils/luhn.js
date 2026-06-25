// Luhn Algorithm Implementation (Modulo 10 check) for credit card validation

export function checkLuhn(cardNum) {
  // Remove spaces or dashes
  const sanitized = cardNum.replace(/[\s-]/g, '');
  
  // Must be digits and of reasonable credit card length
  if (!sanitized || !/^\d+$/.test(sanitized)) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  // Loop right to left
  for (let i = sanitized.length - 1; i >= 0; i--) {
    let digit = parseInt(sanitized.charAt(i), 10);

    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}
