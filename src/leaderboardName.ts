/* The name a player has on the leaderboard, which every signed-in user can
   read. It is never an email address. An account with no name yet goes on
   the board without one, and the board shows that row as "Anonymous".

   supabase-leaderboard-names.sql applies the same rule in the database, for
   rows written before this check and for old copies of the app. */

const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/

/** The name to save or show on the leaderboard, or null for none. */
export function leaderboardName(name: unknown): string | null {
  const text = typeof name === 'string' ? name.trim() : ''
  return text && !EMAIL.test(text) ? text : null
}
