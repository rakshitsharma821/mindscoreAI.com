'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { generateWalletToken } from '@/lib/blockchain'
import { MindScoreAILogo } from '@/components/MindScoreAILogo'
import { ExternalLink } from 'lucide-react'

export default function WalletConnectPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [metaMaskDetected, setMetaMaskDetected] = useState(false)
  const [detectedAccount, setDetectedAccount] = useState<string | null>(null)
  const router = useRouter()

  const getSignMessage = (address: string) =>
    `MindScoreAI wallet verification\nAddress: ${address}\nTime: ${new Date().toISOString()}`

  const getMetaMaskProvider = () => {
    const eth = window.ethereum
    if (!eth) return null
    if (eth.isMetaMask) return eth
    if (Array.isArray(eth.providers)) {
      return eth.providers.find((p: any) => p?.isMetaMask) || null
    }
    return null
  }

  useEffect(() => {
    const init = async () => {
      const provider = getMetaMaskProvider()
      if (!provider) return

      setMetaMaskDetected(true)
      try {
        const accounts = await provider.request({ method: 'eth_accounts' })
        if (Array.isArray(accounts) && accounts[0]) {
          setDetectedAccount(accounts[0])
        }
      } catch {
        // keep silent here; user can still click connect manually
      }
    }

    void init()
  }, [])

  const handleMetaMaskConnect = async () => {
    setError('')
    try {
      const provider = getMetaMaskProvider()
      if (!provider) {
        setError('MetaMask not installed. Please install MetaMask browser extension.')
        return
      }

      setIsLoading(true)

      const accounts = await provider.request({
        method: 'eth_requestAccounts',
      })

      const address = accounts[0]
      setDetectedAccount(address)

      const signMessage = getSignMessage(address)
      const signature = await provider.request({
        method: 'personal_sign',
        params: [signMessage, address],
      })

      await generateWalletToken(address, signature, signMessage)
      router.push('/app/check-in')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to connect MetaMask'
      if (message.toLowerCase().includes('user rejected')) {
        setError('Signature request was rejected. Please approve it in MetaMask to continue.')
      } else {
        setError(message)
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 relative overflow-hidden bg-gradient-to-br from-[#0b1220] via-[#12213a] to-[#1d2d4d]">
      <div className="pointer-events-none absolute -top-20 -left-20 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-rose-400/20 blur-3xl" />

      <Card className="w-full max-w-md p-8 bg-slate-900/60 border-cyan-300/20 shadow-2xl backdrop-blur-md">
        <div className="flex justify-center mb-6">
          <MindScoreAILogo className="w-12 h-12" />
        </div>

        <h1 className="text-3xl font-bold text-center mb-2 bg-gradient-to-r from-cyan-300 via-sky-300 to-amber-300 bg-clip-text text-transparent tracking-tight">
          Connect Wallet
        </h1>
        <p className="text-center text-slate-300 mb-8">
          Wallet connection is required to continue.
        </p>
        <p className="text-center text-slate-400 text-sm mb-4">
          MetaMask flow includes a signature prompt for authentication.
        </p>
        <p className="text-center text-slate-400 text-sm mb-6">
          Privacy notice: Your personal data and sensitive information are not stored.
        </p>

        <div className="mb-4 rounded-lg border border-cyan-200/40 bg-gradient-to-r from-cyan-500/20 to-sky-500/20 px-3 py-2 text-xs text-cyan-50">
          {metaMaskDetected
            ? detectedAccount
              ? `MetaMask detected. Connected account: ${detectedAccount.slice(0, 8)}...${detectedAccount.slice(-6)}`
              : 'MetaMask detected. Click connect to authorize this site.'
            : 'MetaMask not detected. Install MetaMask to continue.'}
        </div>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-4 text-sm">
            {error}
          </div>
        )}

        <Button
          onClick={handleMetaMaskConnect}
          className="w-full h-11 font-semibold mb-4 !text-white shadow-[0_8px_30px_rgba(34,211,238,0.25)] bg-gradient-to-r from-cyan-500 to-sky-500 hover:from-cyan-400 hover:to-sky-400 disabled:opacity-70 disabled:cursor-not-allowed"
          disabled={isLoading}
        >
          <ExternalLink className="w-4 h-4 mr-2" />
          {isLoading ? 'Connecting...' : detectedAccount ? 'Continue with MetaMask' : 'Connect with MetaMask'}
        </Button>

        <div className="mt-6 p-4 bg-slate-800/50 rounded-lg border border-slate-700/60">
          <p className="text-xs text-slate-400 text-center">
            <strong>Don't have a wallet?</strong> Download{' '}
            <a href="https://metamask.io" target="_blank" rel="noopener noreferrer" className="text-cyan-300 hover:text-cyan-200">
              MetaMask
            </a>
            {' '}to get started with Web3
          </p>
        </div>
      </Card>
    </div>
  )
}

declare global {
  interface Window {
    ethereum?: any
  }
}
