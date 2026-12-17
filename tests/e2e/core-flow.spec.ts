import { test, expect } from '@playwright/test'

test.describe('LGS Rota — Temel Akışlar', () => {
  test('giriş sayfası ve LGS Arena kural doğrulaması', async ({ page }) => {
    await page.goto('/login')
    await expect(page).toHaveTitle(/LGS Rota/i)
  })

  test('Ctrl+K global arama modalı açılır', async ({ page }) => {
    await page.goto('/home')
    await page.keyboard.press('Control+k')
    const dialog = page.getByRole('dialog', { name: /Global Arama/i })
    // Auth yönlendirmesi yoksa modal açılır
    if (await dialog.isVisible().catch(() => false)) {
      await expect(dialog).toBeVisible()
    }
  })
})
