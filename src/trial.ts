/* 14-day free trial.

   The trial belongs to an account: it starts when the account is created
   and gives full access for TRIAL_DAYS. After that, full access needs the
   subscription. No card is taken for the trial.

   Guests (no account) have no trial. They can try the first flashcard in
   each topic and are asked to create a free account for anything more. */

export const TRIAL_DAYS = 14

const DAY_MS = 24 * 60 * 60 * 1000

export interface TrialStatus {
  active: boolean
  daysLeft: number
}

const NONE: TrialStatus = { active: false, daysLeft: 0 }

export function trialStatus(startMs: number | null, nowMs: number): TrialStatus {
  if (startMs == null || !Number.isFinite(startMs)) return NONE
  const leftMs = startMs + TRIAL_DAYS * DAY_MS - nowMs
  return { active: leftMs > 0, daysLeft: Math.max(0, Math.ceil(leftMs / DAY_MS)) }
}

/** The trial for an account created at `accountCreatedAt`; none without an account. */
export function currentTrial(accountCreatedAt: string | null | undefined, nowMs: number = Date.now()): TrialStatus {
  if (!accountCreatedAt) return NONE
  return trialStatus(Date.parse(accountCreatedAt), nowMs)
}
