import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

export async function POST(request: Request) {
  try {
    const { name, email, password, teamName } = await request.json()

    // Validate input
    if (!name || !email || !password || !teamName) {
      return NextResponse.json(
        { message: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    })

    if (existingUser) {
      return NextResponse.json(
        { message: 'User already exists' },
        { status: 400 }
      )
    }

    // Check if team name is taken
    const existingTeam = await prisma.team.findUnique({
      where: { name: teamName },
    })

    if (existingTeam) {
      return NextResponse.json(
        { message: 'Team name already taken' },
        { status: 400 }
      )
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Randomly select a power-up from available power-ups
    const powerUps = ['TRIPLE_DOWN', 'BACKGROUND_CHECK', 'ANGEL_INVESTOR']
    const randomPowerUp = powerUps[Math.floor(Math.random() * powerUps.length)]

    // Create team and user in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create team with random power-up
      const team = await tx.team.create({
        data: {
          name: teamName,
          balance: 1000000, // Starting with $1M
          powerup: randomPowerUp as any,
        },
      })

      // Create user
      const user = await tx.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          teamId: team.id,
        },
      })

      return { user, team }
    })

    return NextResponse.json(
      { message: 'User created successfully' },
      { status: 201 }
    )
  } catch (error) {
    // Log detailed error information
    console.error('Registration error details:', {
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      name: error instanceof Error ? error.name : 'Unknown error type'
    })
    
    return NextResponse.json(
      { 
        message: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
} 