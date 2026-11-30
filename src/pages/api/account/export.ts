import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { getUser } from '@/utils/auth'
import { exportAccount } from '@/utils/account'

// Downloads what Mambruk keeps for the signed-in account as JSON.
export const GET: APIRoute = async (context) => {
  const db = env.DB
  const user = await getUser(context)
  if (!db || !user) return context.redirect('/login', 302)

  return new Response(
    JSON.stringify(await exportAccount(db, user.id), null, 2),
    {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': 'attachment; filename="mambruk-data.json"',
        'Cache-Control': 'no-store',
      },
    }
  )
}

export const prerender = false
