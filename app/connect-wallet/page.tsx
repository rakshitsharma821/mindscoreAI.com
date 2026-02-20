'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { generateWalletToken } from '@/lib/blockchain'
import { MindScoreAILogo } from '@/components/MindScoreAILogo'
import { ExternalLink, ArrowRight } from 'lucide-react'

export default function WalletConnectPage() {
  const [walletAddress, setWalletAddress] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleManualConnect = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    const address = walletAddress.trim()
    if (!address) {
      setError('Please enter a wallet address.')
      return
    }

    if (address.startsWith('msai_')) {
      setError('This is your signup token. Please enter a wallet address that starts with 0x.')
      return
    }

    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      setError('Invalid wallet address. Please enter a valid Ethereum-style address (0x...).')
      return
    }

    try {
      setIsLoading(true)
      await generateWalletToken(address)
      router.push('/app/check-in')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect wallet')
    } finally {
      setIsLoading(false)
    }
  }

  const handleMetaMaskConnect = async () => {
    setError('')
    try {
      if (!window.ethereum) {
        setError('MetaMask not installed. Please install MetaMask browser extension.')
        return
      }

      setIsLoading(true)

      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      })

      const address = accounts[0]

      await generateWalletToken(address)
      router.push('/app/check-in')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect MetaMask')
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
          Wallet connection is optional. You can skip and continue in guest mode.
        </p>
        <p className="text-center text-slate-400 text-sm mb-6">
          Privacy notice: Your personal data and sensitive information are not stored.
        </p>

        {error && (
          <div className="bg-red-500/20 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleManualConnect} className="space-y-3 mb-4">
          <Input
            value={walletAddress}
            onChange={(e) => setWalletAddress(e.target.value)}
            placeholder="Enter wallet address (0x...)"
            className="h-11 bg-slate-900/40 border-slate-500/40 text-slate-100 placeholder:text-slate-400"
          />
          <Button
            type="submit"
            className="w-full h-11 font-semibold bg-cyan-600 hover:bg-cyan-700 text-white"
            disabled={isLoading}
          >
            {isLoading ? 'Connecting...' : 'Connect Wallet Address'}
          </Button>
        </form>

        <Button
          onClick={handleMetaMaskConnect}
          className="w-full h-11 font-semibold bg-amber-500 hover:bg-amber-600 text-slate-900 mb-3"
          disabled={isLoading}
        >
          <ExternalLink className="w-4 h-4 mr-2" />
          {isLoading ? 'Connecting...' : 'Connect with MetaMask'}
        </Button>

        <Button
          onClick={() => router.push('/app/check-in')}
          variant="outline"
          className="w-full h-11 font-semibold border-slate-500 text-slate-100 hover:bg-slate-800"
        >
          <ArrowRight className="w-4 h-4 mr-2" />
          Skip for now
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
