// What deleting an account removes, in order, as [sql, ...params] for one D1
// batch. Plain JS so node --test can import it. Rows go before the rows they
// point to, so the batch does not lean on foreign keys.

/**
 * @param {{ id: string, email: string }} user
 * @param {string | null} handle the user's bio page, when there is one
 * @param {number} now
 * @returns {[string, ...(string | number)[]][]}
 */
export function deletionStatements(user, handle, now) {
  /** @type {[string, ...(string | number)[]][]} */
  const statements = []
  if (handle) {
    statements.push(
      // Aliases have no foreign key to pages, so they would outlive the page.
      ['DELETE FROM links WHERE handle = ?', handle],
      ['DELETE FROM page_links WHERE handle = ?', handle],
      ['DELETE FROM pages WHERE handle = ?', handle],
      [
        'INSERT OR IGNORE INTO retired_handles (handle, retired_at) VALUES (?, ?)',
        handle,
        now,
      ]
    )
  }
  statements.push(
    ['DELETE FROM links WHERE user_id = ?', user.id],
    [
      'DELETE FROM login_tokens WHERE user_id = ? OR email = ?',
      user.id,
      user.email.trim().toLowerCase(),
    ],
    ['DELETE FROM sessions WHERE user_id = ?', user.id],
    ['DELETE FROM users WHERE id = ?', user.id]
  )
  return statements
}
