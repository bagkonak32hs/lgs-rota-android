let message: string | null = null

/** Verildiği sürece Android geri tuşu ilk basışta bu uyarıyı gösterir, ikinci basışta sayfadan çıkar. */
export function setBackGuard(warning: string | null): void {
  message = warning
}

export function getBackGuard(): string | null {
  return message
}
