import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.teamId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { powerupType, startupId } = await request.json()

    // Get the team
    const team = await prisma.team.findUnique({
      where: { id: session.user.teamId },
    })

    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    // Check if power-up has already been used
    if (team.powerupUsed) {
      return NextResponse.json({ error: 'Power-up already used' }, { status: 400 })
    }

    // Check if team has this power-up
    if (team.powerup !== powerupType) {
      return NextResponse.json({ error: 'Invalid power-up' }, { status: 400 })
    }

    // Handle ANGEL_INVESTOR power-up (can be used immediately)
    if (powerupType === 'ANGEL_INVESTOR') {
      const updatedTeam = await prisma.team.update({
        where: { id: team.id },
        data: {
          balance: {
            increment: 100000,
          },
          powerupUsed: true,
        },
      })

      return NextResponse.json({
        message: 'Angel Investor power-up activated! +$100,000',
        team: updatedTeam,
      })
    }

    // Handle BACKGROUND_CHECK power-up
    if (powerupType === 'BACKGROUND_CHECK') {
      if (!startupId) {
        return NextResponse.json({ error: 'Startup ID required' }, { status: 400 })
      }

      const startup = await prisma.startup.findUnique({
        where: { id: startupId },
        select: {
          id: true,
          name: true,
          founderFact: true,
        },
      })

      if (!startup) {
        return NextResponse.json({ error: 'Startup not found' }, { status: 404 })
      }

      // Mark power-up as used
      await prisma.team.update({
        where: { id: team.id },
        data: {
          powerupUsed: true,
        },
      })

      return NextResponse.json({
        message: 'Background Check activated!',
        founderFact: startup.founderFact || 'No special information available about this founder.',
      })
    }

    // For TRIPLE_DOWN, mark as ready (will be used on next investment)
    if (powerupType === 'TRIPLE_DOWN') {
      return NextResponse.json({
        message: 'Triple Down power-up activated! Make your next investment to use it.',
        powerupType,
      })
    }

    return NextResponse.json({
      error: 'Invalid power-up type',
    }, { status: 400 })
  } catch (error) {
    console.error('Error using power-up:', error)
    return NextResponse.json({ error: 'Failed to use power-up' }, { status: 500 })
  }
}
