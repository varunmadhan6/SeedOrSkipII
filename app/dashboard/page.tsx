'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

interface Startup {
  id: string
  name: string
  description: string
  pitch: string
  outcome: 'PENDING' | 'SUCCESS' | 'FAILURE'
}

interface Investment {
  id: string
  amount: number
  powerupUsed: string | null
  startup: {
    name: string
    description: string
    outcome: 'PENDING' | 'SUCCESS' | 'FAILURE'
  }
  createdAt: string
}

interface Team {
  id: string
  name: string
  balance: number
  powerup: string | null
  powerupUsed: boolean
}

export default function Dashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [team, setTeam] = useState<Team | null>(null)
  const [startups, setStartups] = useState<Startup[]>([])
  const [investments, setInvestments] = useState<Investment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [investmentAmount, setInvestmentAmount] = useState<string>('')
  const [selectedStartup, setSelectedStartup] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [usePowerup, setUsePowerup] = useState(false)
  const [founderFact, setFounderFact] = useState<string | null>(null)
  const [showFounderFact, setShowFounderFact] = useState(false)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [teamRes, startupsRes] = await Promise.all([
          fetch('/api/team'),
          fetch('/api/startups'),
        ])

        if (!teamRes.ok) throw new Error('Failed to fetch team data')
        if (!startupsRes.ok) throw new Error('Failed to fetch startups')

        const [teamData, startupsData] = await Promise.all([
          teamRes.json(),
          startupsRes.json(),
        ])

        setTeam(teamData.team)
        setInvestments(teamData.investments)
        setStartups(startupsData.startups)
      } catch (error) {
        setError('Failed to load data')
      } finally {
        setLoading(false)
      }
    }

    if (session?.user) {
      fetchData()
    }
  }, [session, refreshKey])

  useEffect(() => {
    const interval = setInterval(() => {
      setRefreshKey(prev => prev + 1)
    }, 5000)

    return () => clearInterval(interval)
  }, [])

  const handleInvestment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedStartup || !investmentAmount) return

    try {
      const response = await fetch('/api/investments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          startupId: selectedStartup,
          amount: parseFloat(investmentAmount),
          usePowerup: usePowerup && team?.powerup ? team.powerup : null,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to make investment')
      }

      const data = await response.json()
      setTeam(data.team)
      setInvestments([...investments, data.investment])
      setInvestmentAmount('')
      setSelectedStartup(null)
      setUsePowerup(false)
      setShowFounderFact(false)
      setFounderFact(null)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to make investment')
    }
  }

  const handleUsePowerup = async (powerupType: string, startupId?: string) => {
    try {
      const response = await fetch('/api/powerups/use', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          powerupType,
          startupId,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to use power-up')
      }

      const data = await response.json()

      // Handle specific power-up responses
      if (powerupType === 'ANGEL_INVESTOR') {
        setTeam(data.team)
        alert(data.message)
        setRefreshKey(prev => prev + 1)
      } else if (powerupType === 'BACKGROUND_CHECK') {
        setFounderFact(data.founderFact)
        setShowFounderFact(true)
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to use power-up')
    }
  }

  const getPowerupDisplay = (powerup: string | null) => {
    const powerupDescriptions: { [key: string]: { emoji: string; name: string; desc: string } } = {
      TRIPLE_DOWN: { emoji: '💸', name: 'Triple Down', desc: '3x returns on success, 3x loss on failure' },
      BACKGROUND_CHECK: { emoji: '🕵️', name: 'Founder Background Check', desc: 'Reveal founder fact' },
      ANGEL_INVESTOR: { emoji: '🪽', name: 'Angel Investor', desc: 'Receive $100,000 loan' },
    }
    return powerup ? powerupDescriptions[powerup] : null
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-red-500">{error}</div>
      </div>
    )
  }

  const powerupInfo = team?.powerup ? getPowerupDisplay(team.powerup) : null

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2 text-[#34d399]">Team Dashboard</h1>
        <p className="text-[#a7f3d0]">
          Welcome, {team?.name}! Your current balance: ${team?.balance.toLocaleString()}
        </p>
        {powerupInfo && (
          <div className={`mt-4 p-4 rounded-lg border ${team?.powerupUsed ? 'bg-gray-700/30 border-gray-600' : 'bg-[#10b981]/10 border-[#10b981]/30'}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-[#34d399]">
                  {powerupInfo.emoji} {powerupInfo.name} {team?.powerupUsed && '(USED)'}
                </h3>
                <p className="text-sm text-[#a7f3d0]">{powerupInfo.desc}</p>
              </div>
              {!team?.powerupUsed && team && (team.powerup === 'ANGEL_INVESTOR' || team.powerup === 'BACKGROUND_CHECK' || team.powerup === 'TRIPLE_DOWN') && (
                <button
                  onClick={() => {
                    if (team && team.powerup === 'ANGEL_INVESTOR') {
                      handleUsePowerup(team.powerup)
                    } else if (team && team.powerup === 'BACKGROUND_CHECK' && selectedStartup) {
                      handleUsePowerup(team.powerup, selectedStartup)
                    } else if (team && team.powerup === 'TRIPLE_DOWN') {
                      handleUsePowerup(team.powerup)
                      setUsePowerup(true)
                    }
                  }}
                  disabled={team && team.powerup === 'BACKGROUND_CHECK' && !selectedStartup}
                  className="px-4 py-2 bg-[#10b981] text-white rounded-md hover:bg-[#059669] disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
                >
                  Use Power-up
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-[#0a2618]/80 rounded-lg shadow-md p-6 border border-[#10b981]/20 backdrop-blur-sm">
          <h2 className="text-xl font-semibold mb-4 text-[#34d399]">Current Investment Round</h2>
          {startups.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-[#a7f3d0]">Waiting for the next startup pitch...</p>
            </div>
          ) : (
            <div className="space-y-4">
              {startups.map((startup) => (
                <div
                  key={startup.id}
                  className="border border-[#10b981]/20 rounded-lg p-4 bg-[#0a2618]/60 backdrop-blur-sm"
                >
                  <h3 className="font-medium text-[#34d399]">{startup.name}</h3>
                  <p className="text-sm text-[#a7f3d0] mt-1">{startup.description}</p>
                  <p className="text-sm text-[#a7f3d0] mt-2">{startup.pitch}</p>
                  
                  {showFounderFact && selectedStartup === startup.id && founderFact && (
                    <div className="mt-4 p-3 bg-[#10b981]/10 border border-[#10b981]/30 rounded-md">
                      <p className="text-sm text-[#34d399] font-semibold">🕵️ Founder Fact:</p>
                      <p className="text-sm text-[#a7f3d0] mt-1">{founderFact}</p>
                    </div>
                  )}
                  
                  {usePowerup && team?.powerup === 'TRIPLE_DOWN' && selectedStartup === startup.id && (
                    <div className="mt-4 p-3 bg-[#fbbf24]/10 border border-[#fbbf24]/30 rounded-md">
                      <p className="text-sm text-[#fbbf24] font-semibold">💸 Triple Down Active!</p>
                      <p className="text-sm text-[#fef3c7] mt-1">Your next investment will have 3x returns on success or 3x loss on failure</p>
                    </div>
                  )}
                  
                  {selectedStartup === startup.id ? (
                    <form onSubmit={handleInvestment} className="mt-4 space-y-3">
                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={investmentAmount}
                          onChange={(e) => setInvestmentAmount(e.target.value)}
                          placeholder="Investment amount"
                          className="flex-1 px-3 py-2 border rounded-md bg-[#0a2618]/80 border-[#10b981]/30 text-[#e6f7f0] placeholder-[#10b981]/50"
                          min="0"
                          max={team?.balance}
                          step="1000"
                          required
                        />
                        <button
                          type="submit"
                          name="action"
                          value="seed"
                          className="px-4 py-2 bg-[#10b981] text-white rounded-md hover:bg-[#059669] transition-colors"
                        >
                          Seed
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedStartup(null)
                            setInvestmentAmount('')
                            setUsePowerup(false)
                            setShowFounderFact(false)
                          }}
                          className="px-4 py-2 bg-[#0d9488] text-white rounded-md hover:bg-[#0f766e] transition-colors"
                        >
                          Skip
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      onClick={() => setSelectedStartup(startup.id)}
                      className="mt-4 px-4 py-2 bg-[#10b981] text-white rounded-md hover:bg-[#059669] transition-colors"
                    >
                      Make Investment
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#0a2618]/80 rounded-lg shadow-md p-6 border border-[#10b981]/20 backdrop-blur-sm">
          <h2 className="text-xl font-semibold mb-4 text-[#34d399]">Investment History</h2>
          {investments.length === 0 ? (
            <p className="text-[#a7f3d0] text-center py-4">No investments made yet</p>
          ) : (
            <div className="space-y-4">
              {investments.map((investment) => (
                <div
                  key={investment.id}
                  className="border border-[#10b981]/20 rounded-lg p-4 bg-[#0a2618]/60 backdrop-blur-sm"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium text-[#34d399]">{investment.startup.name}</h3>
                      <p className="text-sm text-[#a7f3d0]">
                        Amount: ${investment.amount.toLocaleString()}
                      </p>
                      <p className="text-sm text-[#a7f3d0]">
                        Date: {new Date(investment.createdAt).toLocaleDateString()}
                      </p>
                      {investment.powerupUsed === 'TRIPLE_DOWN' && (
                        <p className="text-sm text-[#fbbf24] mt-1">
                          💸 Triple Down Used
                        </p>
                      )}
                      {investment.startup.outcome !== 'PENDING' && (
                        <p className={`text-sm font-medium mt-1 ${
                          investment.startup.outcome === 'SUCCESS' 
                            ? 'text-[#34d399]' 
                            : 'text-[#f87171]'
                        }`}>
                          {investment.startup.outcome === 'SUCCESS' 
                            ? investment.powerupUsed === 'TRIPLE_DOWN'
                              ? `Profit: +$${(investment.amount * 3.0).toLocaleString()} (3.0x)`
                              : `Profit: +$${(investment.amount * 2.0).toLocaleString()} (2.0x)`
                            : investment.powerupUsed === 'TRIPLE_DOWN'
                              ? `Loss: -$${(investment.amount * 3.0).toLocaleString()} (3.0x)`
                              : `Loss: -$${investment.amount.toLocaleString()}`
                          }
                        </p>
                      )}
                    </div>
                    <span
                      className={`inline-block px-2 py-1 rounded text-sm ${
                        investment.startup.outcome === 'PENDING'
                          ? 'bg-[#0d9488]/30 text-[#2dd4bf]'
                          : investment.startup.outcome === 'SUCCESS'
                          ? 'bg-[#10b981]/30 text-[#34d399]'
                          : 'bg-[#ef4444]/30 text-[#f87171]'
                      }`}
                    >
                      {investment.startup.outcome}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
} 