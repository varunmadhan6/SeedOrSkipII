import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Delete all data in order (respecting foreign key constraints)
    await prisma.investment.deleteMany({})
    console.log('✓ Deleted all investments')
    
    await prisma.team.deleteMany({})
    console.log('✓ Deleted all teams')
    
    await prisma.user.deleteMany({
      where: {
        role: { not: 'ADMIN' }
      }
    })
    console.log('✓ Deleted all non-admin users')
    
    // Reset all startups to PENDING
    await prisma.startup.updateMany({
      data: {
        outcome: 'PENDING'
      }
    })
    console.log('✓ Reset all startup outcomes to PENDING')

    return NextResponse.json({ 
      message: 'Game reset successfully',
      deleted: {
        investments: true,
        teams: true,
        users: true,
      },
      reset: {
        startups: true
      }
    })
  } catch (error) {
    console.error('Error resetting game:', error)
    return NextResponse.json({ error: 'Failed to reset game' }, { status: 500 })
  }
}