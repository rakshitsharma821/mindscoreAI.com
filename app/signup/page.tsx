'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { UserPlus } from 'lucide-react'

const API_URL = process.env.NEXT_PUBLIC_API_URL

function createAnonymousId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `anon_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

export default function SignupPage() {
  const router = useRouter()
  const [token, setToken] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const existingToken = localStorage.getItem('authToken')
    if (existingToken) {
      setToken(existingToken)
    }
  }, [])

  const handleGenerateToken = async () => {
    setError('')
    setCopied(false)

    if (!API_URL) {
      setError('Backend URL not configured')
      return
    }

    if (token) return

    let anonymousId = localStorage.getItem('anonymousId')
    if (!anonymousId) {
      anonymousId = createAnonymousId()
      localStorage.setItem('anonymousId', anonymousId)
    }

    setIsLoading(true)
    try {
      const res = await fetch(`${API_URL}/api/auth/anonymous-signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ anonymousId }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.message || 'Token generation failed')
      }

      localStorage.setItem('authToken', data.token)
      document.cookie = `authToken=${data.token}; path=/; max-age=31536000; SameSite=Strict`
      setToken(data.token)
    } catch (err) {
      if (err instanceof TypeError) {
        setError('Unable to reach backend. Start backend at http://localhost:5000 and try again.')
      } else {
        setError(err instanceof Error ? err.message : 'Token generation failed')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleCopyToken = async () => {
    if (!token) return
    try {
      await navigator.clipboard.writeText(token)
      setCopied(true)
    } catch {
      setError('Copy failed. Please save the token manually.')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
      <Card className="w-full max-w-md p-8 border border-border/70 shadow-xl bg-card/95 backdrop-blur-sm">
        <div className="flex justify-center mb-6">
          <div className="p-3 bg-gradient-to-br from-primary/20 to-accent/20 rounded-xl">
            <UserPlus className="w-6 h-6 text-primary" />
          </div>
        </div>

        <h1 className="text-2xl font-bold text-center mb-2 tracking-tight">Anonymous Signup</h1>
        <p className="text-center text-muted-foreground mb-6">
          Anonymous profile is created once. Continue to proceed.
        </p>

        {!token && (
          <Button
            type="button"
            className="w-full mb-4 h-11 font-semibold shadow-md shadow-primary/20"
            onClick={handleGenerateToken}
            disabled={isLoading}
          >
            {isLoading ? 'Preparing Profile...' : 'Start Anonymous Profile'}
          </Button>
        )}

        {token && (
          <div className="space-y-3">
            <div className="rounded-lg border border-border/70 bg-background/70 px-3 py-3 space-y-2">
              <p className="text-xs text-muted-foreground">Your token</p>
              <p className="font-mono text-xs break-all">{token}</p>
            </div>
            <Button type="button" variant="outline" className="w-full h-10 font-medium" onClick={handleCopyToken}>
              {copied ? 'Token Copied' : 'Copy Token'}
            </Button>
            <Button type="button" className="w-full h-11 font-semibold" onClick={() => router.push('/connect-wallet')}>
              Continue
            </Button>
          </div>
        )}

        <div className="mt-6 rounded-lg border border-border/70 bg-background/70 px-3 py-2">
          <p className="text-xs text-muted-foreground text-center">
            Note: this anonymous profile is local to your browser.
          </p>
        </div>

        {error && (
          <p className="text-sm text-destructive mt-4 text-center">{error}</p>
        )}
      </Card>
    </div>
  )
}
