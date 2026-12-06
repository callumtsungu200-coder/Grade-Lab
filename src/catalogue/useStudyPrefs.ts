/* The student's subject and board preferences as React state: read from this
   device straight away, then reconciled with the account's copy when signed
   in (see reconcilePrefs). Nothing is sent to the account until its copy has
   been read, so a device that could not reach it never overwrites it. */

import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchStudyRow, saveStudyColumn } from '../supabaseClient.js'
import { emptyPrefs, loadLocalPrefs, reconcilePrefs, sanitisePrefs, saveLocalPrefs } from './prefs'
import type { StudyPrefs } from './types'

const OWNER_KEY = 'gradelab-study-prefs-owner'
/** `updatedAt` of the account copy this device last agreed with. */
const BASE_KEY = 'gradelab-study-prefs-base'
function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* ignore */
  }
}
function localBase(): number | null {
  const n = Number(read(BASE_KEY) ?? NaN)
  return Number.isFinite(n) ? n : null
}

/** 'device': not signed in. 'unavailable': the account copy could not be reached. */
export type PrefsSync = 'device' | 'loading' | 'synced' | 'unavailable'

export interface StudyPrefsState {
  prefs: StudyPrefs
  /** False while the account copy is still loading; do not ask first-run questions until true. */
  ready: boolean
  sync: PrefsSync
  /** Apply a change. `fn` gets the current preferences and the time (ms). */
  update: (fn: (prefs: StudyPrefs, now: number) => StudyPrefs) => void
}

export function useStudyPrefs(userId: string | null): StudyPrefsState {
  const [prefs, setPrefs] = useState<StudyPrefs>(loadLocalPrefs)
  const [sync, setSync] = useState<PrefsSync>(userId ? 'loading' : 'device')
  const prefsRef = useRef(prefs)
  prefsRef.current = prefs
  const userRef = useRef(userId)
  userRef.current = userId
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const busy = useRef(false)
  const again = useRef(false)

  /** Read the account copy, settle the two copies, and send this device's
      copy up only if it won. Runs one at a time; a change made while it runs
      triggers one more pass. */
  const reconcile = useCallback((uid: string) => {
    if (busy.current) {
      again.current = true
      return
    }
    busy.current = true
    const done = (state: PrefsSync) => {
      busy.current = false
      if (userRef.current !== uid) return
      setSync(state)
      if (again.current) {
        again.current = false
        reconcile(uid)
      }
    }
    fetchStudyRow(uid).then((res: { data: { prefs?: unknown } | null; error: string | null }) => {
      if (userRef.current !== uid) {
        busy.current = false
        return
      }
      if (res.error) return done('unavailable')
      const cloud = sanitisePrefs(res.data?.prefs)
      const result = reconcilePrefs(prefsRef.current, cloud, localBase())
      if (result.prefs !== prefsRef.current) {
        prefsRef.current = result.prefs
        saveLocalPrefs(result.prefs)
        setPrefs(result.prefs)
      }
      if (!result.push) {
        write(BASE_KEY, String(cloud.updatedAt))
        return done('synced')
      }
      const sent = result.prefs
      saveStudyColumn(uid, 'prefs', sent).then((saved: { ok: boolean }) => {
        if (saved.ok && userRef.current === uid) write(BASE_KEY, String(sent.updatedAt))
        done(saved.ok ? 'synced' : 'unavailable')
      })
    })
  }, [])

  // Reconcile with the account at sign-in, and again when the connection returns.
  useEffect(() => {
    if (!userId) {
      setSync('device')
      return
    }
    setSync('loading')
    // Preferences left on this device by a different account are not this
    // account's: only the account copy counts then. Done before the fetch so
    // it also holds when the account copy cannot be reached.
    const owner = read(OWNER_KEY)
    write(OWNER_KEY, userId)
    if (owner !== userId) {
      write(BASE_KEY, null)
      if (owner) {
        const empty = emptyPrefs()
        prefsRef.current = empty
        saveLocalPrefs(empty)
        setPrefs(empty)
      }
    }
    busy.current = false
    again.current = false
    reconcile(userId)
    const online = () => reconcile(userId)
    window.addEventListener('online', online)
    return () => window.removeEventListener('online', online)
  }, [userId, reconcile])

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const update = useCallback(
    (fn: (prefs: StudyPrefs, now: number) => StudyPrefs) => {
      const next = fn(prefsRef.current, Date.now())
      if (next === prefsRef.current) return
      prefsRef.current = next
      saveLocalPrefs(next)
      setPrefs(next)
      const uid = userRef.current
      if (!uid) return
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => reconcile(uid), 600)
    },
    [reconcile],
  )

  return { prefs, ready: sync !== 'loading', sync, update }
}
