export function formatEGP(amount: number): string {
  const rounded = Math.round(amount);
  return `${rounded.toLocaleString('en-US')} ج.م`;
}

export function calcBundlePrice(sum: number): number {
  // 7% bundle discount, rounded cleanly to nearest 50 EGP for crisp Egyptian pricing
  return Math.round((sum * 0.93) / 50) * 50;
}

export function generateOrderCode(): string {
  const num = Math.floor(100000 + Math.random() * 899999);
  return `LM-${num}`;
}

export function generateFawryCode(): string {
  const digits = Array.from({ length: 10 }, () => Math.floor(Math.random() * 10)).join('');
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
}

export function isValidEgyptPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return /^01[0125][0-9]{8}$/.test(digits);
}

export function validatePromo(code: string): { valid: boolean; rate: number; message: string } {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return { valid: false, rate: 0, message: '' };
  if (normalized === 'LOAMY10' || normalized === 'لومي10') {
    return { valid: true, rate: 0.1, message: 'تم تفعيل خصم ١٠٪ على إجمالي المنتجات.' };
  }
  if (normalized === 'GARDEN15') {
    return { valid: true, rate: 0.15, message: 'تم تفعيل خصم ١٥٪ لموسم الزراعة.' };
  }
  return { valid: false, rate: 0, message: 'كود الخصم غير صحيح. جرّب LOAMY10.' };
}

export function formatItemsCountArabic(count: number): string {
  if (count === 0) return 'لا توجد قطع';
  if (count === 1) return 'قطعة واحدة';
  if (count === 2) return 'قطعتان';
  if (count >= 3 && count <= 10) return `${count} قطع`;
  return `${count} قطعة`;
}
