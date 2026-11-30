import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { getUser } from '@/utils/auth'
import { normalizeName } from '@/utils/emailLogin.js'

// Renames the signed-in account.
export const POST: APIRoute = async (context) => {
  const db = env.DB
  const user = await getUser(context)
  if (!db || !user) return context.redirect('/login', 302)

  const form = await context.request.formData().catch(() => null)
  const name = normalizeName(form?.get('name'))
  if (!name) return context.redirect('/settings?error=invalid_name', 302)

  await db
    .prepare('UPDATE users SET name = ? WHERE id = ?')
    .bind(name, user.id)
    .run()
  return context.redirect('/settings?done=name', 302)
}

export const prerender = false
