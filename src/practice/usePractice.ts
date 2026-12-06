/* Maths practice results as React state: this device's copy straight away,
   merged with the account's copy when signed in (see mergeStores). */

import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchStudyRow, saveStudyColumn } from '../supabaseClient.js'
import { emptyStore, loadStore, mergeStores, recordAnswers, sameStore, sanitiseStore, saveStore } from './progress'
import type { Answered, PracticeStore } from './progress'

const OWNER_KEY = 'gradelab-maths-practice-owner'

export function usePractice(userId: string | null): { store: PracticeStore; record: (answers: Answered[]) => void } {
  const [store, setStore] = useState<PracticeStore>(loadStore)
  const storeRef = useRef(store)
  storeRef.current = store
  const userRef = useRef(userId)
  userRef.current = userId

  // True once this account's copy has been merged in. Until then a save
  // would replace the account's results with this device's alone.
  const loaded = useRef(false)

  /** Merge the account copy into this device's, then save the result back. */
  const reconcile = useCallback((uid: string, stale: () => boolean = () => false) => {
    fetchStudyRow(uid).then((res: { data: { practice?: unknown } | null; error: string | null }) => {
      if (stale() || userRef.current !== uid || res.error) return
      loaded.current = true
      const cloud = sanitiseStore(res.data?.practice)
      const merged = mergeStores(storeRef.current, cloud)
      if (!sameStore(merged, storeRef.current)) {
        storeRef.current = merged
        saveStore(merged)
        setStore(merged)
      }
      if (!sameStore(merged, cloud)) saveStudyColumn(uid, 'practice', merged)
    })
  }, [])

  useEffect(() => {
    if (!userId) return
    // Results left on this device by a different account are not this
    // account's: start again from the account copy alone.
    let owner: string | null = null
    try {
      owner = localStorage.getItem(OWNER_KEY)
      localStorage.setItem(OWNER_KEY, userId)
    } catch {
      /* storage blocked */
    }
    if (owner && owner !== userId) {
      const empty = emptyStore()
      storeRef.current = empty
      saveStore(empty)
      setStore(empty)
    }
    loaded.current = false
    let cancelled = false
    reconcile(userId, () => cancelled)
    return () => {
      cancelled = true
    }
  }, [userId, reconcile])

  const record = useCallback((answers: Answered[]) => {
    if (!answers.length) return
    const next = recordAnswers(storeRef.current, answers, Date.now())
    storeRef.current = next
    saveStore(next)
    setStore(next)
    const uid = userRef.current
    if (!uid) return
    if (loaded.current) saveStudyColumn(uid, 'practice', next)
    else reconcile(uid)
  }, [reconcile])

  return { store, record }
}
