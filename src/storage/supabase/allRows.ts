const PAGE = 1000

/** Supabase tek istekte en fazla 1000 satır verir; liste daha uzunsa kalan sayfaları da okur. Sorgu sıralı olmalıdır. */
export async function allRows<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<{ data: T[] | null; error: unknown }> {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1)
    if (error) return { data: null, error }
    const part = (data ?? []) as T[]
    rows.push(...part)
    if (part.length < PAGE) return { data: rows, error: null }
  }
}
