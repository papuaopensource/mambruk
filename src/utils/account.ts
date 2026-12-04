// Account changes from /settings, which are a new email address, deletion and
// export.
import { findUser } from './auth'
import { deletionStatements } from './deletion.js'
import { avatarKey } from './avatar.js'

// changeEmail moves the account to its confirmed new address. It returns the
// old address and the name, 'taken' when another account has the address by
// now, or null when the account is gone.
export async function changeEmail(
  db: D1Database,
  userId: string,
  email: string
) {
  const user = await db
    .prepare('SELECT email, name FROM users WHERE id = ?')
    .bind(userId)
    .first<{ email: string; name: string | null }>()
  if (!user) return null

  const other = await findUser(db, email)
  if (other && other.id !== userId) return 'taken' as const

  // Email accounts keep the address in provider_id too.
  await db.batch([
    db
      .prepare(
        `UPDATE users SET email = ?,
           provider_id = CASE WHEN provider = 'email' THEN ? ELSE provider_id END
         WHERE id = ?`
      )
      .bind(email, email, userId),
    db
      .prepare('DELETE FROM login_tokens WHERE email IN (?, ?) OR user_id = ?')
      .bind(email, user.email.trim().toLowerCase(), userId),
  ])
  return user
}

// deleteAccount removes the user and everything under it in one batch, and
// retires the handle.
export async function deleteAccount(
  db: D1Database,
  user: { id: string; email: string },
  avatars: R2Bucket | undefined
) {
  const page = await db
    .prepare('SELECT handle, avatar_url FROM pages WHERE user_id = ?')
    .bind(user.id)
    .first<{ handle: string; avatar_url: string | null }>()
  await db.batch(
    deletionStatements(user, page?.handle ?? null, Date.now()).map(
      ([sql, ...params]) => db.prepare(sql).bind(...params)
    )
  )
  // The bio page photo leaves R2 after the batch.
  const photo = avatarKey(page?.avatar_url)
  if (photo) {
    await avatars?.delete(photo).catch((error: unknown) => {
      console.error('Failed to delete photo:', error)
    })
  }
}

// exportAccount gathers what Mambruk keeps for the user, for a JSON download.
export async function exportAccount(db: D1Database, userId: string) {
  const account = await db
    .prepare(
      'SELECT email, name, avatar_url, created_at FROM users WHERE id = ?'
    )
    .bind(userId)
    .first()
  const page = await db
    .prepare(
      `SELECT handle, title, tagline, avatar_url, theme, colors, style, published,
         created_at
       FROM pages WHERE user_id = ?`
    )
    .bind(userId)
    .first<{ handle: string }>()
  const [buttons, aliases, links] = await Promise.all([
    page
      ? db
          .prepare(
            `SELECT section, label, description, url, icon, position
             FROM page_links WHERE handle = ? ORDER BY position`
          )
          .bind(page.handle)
          .all()
      : null,
    page
      ? db
          .prepare(
            'SELECT code, url, clicks, created_at FROM links WHERE handle = ? ORDER BY code'
          )
          .bind(page.handle)
          .all()
      : null,
    db
      .prepare(
        `SELECT code, url, clicks, created_at FROM links
         WHERE user_id = ? AND handle = '' ORDER BY created_at`
      )
      .bind(userId)
      .all(),
  ])

  return {
    exported_at: new Date().toISOString(),
    account,
    page,
    buttons: buttons?.results ?? [],
    aliases: aliases?.results ?? [],
    links: links.results ?? [],
  }
}
