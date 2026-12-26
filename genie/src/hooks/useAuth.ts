import { useCallback, useEffect, useState } from 'react'
import { getDemoToken, getMe, getToken, updateProfile } from '../services/api'
import type { User } from '../types'

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  useEffect(() => {
    let active = true
    async function init() {
      try {
        let u: User
        if (getToken()) {
          try {
            u = await getMe()
          } catch {
            const demo = await getDemoToken()
            u = demo.user
          }
        } else {
          const demo = await getDemoToken()
          u = demo.user
        }
        if (active) setUser(u)
      } catch (err) {
        if (active) {
          setAuthError(err instanceof Error ? err.message : 'Unable to connect to Twiggy Genie backend')
        }
      } finally {
        if (active) setAuthLoading(false)
      }
    }
    init()
    return () => {
      active = false
    }
  }, [])

  const updateUserPrefs = useCallback(
    async (patch: {
      default_city?: string
      default_address?: string
      dietary_preference?: string | null
      allergens?: string[]
    }) => {
      const updated = await updateProfile(patch)
      setUser(updated)
      return updated
    },
    [],
  )

  return { user, authLoading, authError, updateUserPrefs }
}
