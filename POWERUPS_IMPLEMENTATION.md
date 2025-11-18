# Power-Ups Implementation Guide

## Overview
This document describes the power-ups system implemented in the Seed Or Skip investment game. Teams receive one randomly assigned power-up when they register, and can use it only once throughout the game.

## Power-Ups Available

### 💸 Triple Down
- **Effect**: If you Seed and the startup succeeds, your return is 3x rather than 2x; but if it fails, you lose 3x as much.
- **Usage**: Click "Use Power-up" button to activate, then make your investment
- **Implementation**: Tracked in `Investment.powerupUsed`, applied when admin sets startup outcome
- **UI Flow**: 
  1. Click "Use Power-up" button
  2. See yellow indicator showing Triple Down is active
  3. Enter investment amount and click "Seed"
  4. Investment is made with Triple Down effect

### 🕵️ Founder Background Check
- **Effect**: Uncover one fun fact about the founder of the startup in this round.
- **Usage**: Select a startup, then click "Use Power-up" button
- **Implementation**: Reveals `Startup.founderFact` field set by admin during startup creation

### 🪽 Angel Investor
- **Effect**: Receive an anonymous loan of $100,000 (your account gets updated with more money).
- **Usage**: Click "Use Power-up" button from dashboard (available anytime)
- **Implementation**: Immediately adds $100,000 to team balance

## Database Schema Changes

### Team Model
```prisma
model Team {
  powerup       PowerUp?  // Assigned randomly at registration
  powerupUsed   Boolean   @default(false) // Track if power-up has been used
  // ... other fields
}
```

### Startup Model
```prisma
model Startup {
  founderFact   String?   // Hidden fact for Founder Background Check power-up
  // ... other fields
}
```

### Investment Model
```prisma
model Investment {
  powerupUsed   PowerUp?  // Track which power-up was used for this investment
  // ... other fields
}
```

### PowerUp Enum
```prisma
enum PowerUp {
  TRIPLE_DOWN
  SYSTEM_ERROR
  BACKGROUND_CHECK
  SABOTAGE
  ANGEL_INVESTOR
}
```

## API Endpoints Modified

### `/api/register` (POST)
- **Change**: Randomly assigns one of 5 power-ups to new teams
- **Logic**: Uses `Math.random()` to select from available power-ups array

### `/api/admin/startups` (POST)
- **Change**: Accepts `founderFact` field when creating startups
- **Usage**: Admin can add founder facts that are revealed with Background Check power-up

### `/api/team` (GET)
- **Change**: Returns `powerup` and `powerupUsed` fields for the team
- **Also Returns**: `powerupUsed` field for each investment

### `/api/investments` (POST)
- **Change**: Accepts `usePowerup` parameter
- **Logic**: 
  - Tracks which power-up was used in investment
  - Marks power-up as used for TRIPLE_DOWN, SYSTEM_ERROR, SABOTAGE
  - Applies SABOTAGE logic to find richest team

### `/api/powerups/use` (POST) - NEW ENDPOINT
- **Purpose**: Handle immediate power-up activation
- **Handles**:
  - ANGEL_INVESTOR: Add $100,000 to balance
  - BACKGROUND_CHECK: Reveal founder fact for selected startup
  - Other power-ups: Return ready status (applied during investment)

### `/api/admin/startups/[id]/outcome` (PUT)
- **Change**: Applies power-up effects when setting outcome
- **Logic**:
  - **SUCCESS**: 
    - TRIPLE_DOWN: 3x multiplier instead of 2x
    - Normal: 2x multiplier
  - **FAILURE**:
    - SYSTEM_ERROR: Refund 65% of investment
    - TRIPLE_DOWN: Lose additional 2x (total 3x loss)
    - Normal: No refund

## UI Changes

### Dashboard (`/app/dashboard/page.tsx`)
1. **Power-up Display Section**:
   - Shows team's assigned power-up with emoji and description
   - Displays "USED" status if already activated
   - Button to use ANGEL_INVESTOR or BACKGROUND_CHECK immediately

2. **Investment Form**:
   - Checkbox to use power-up (for TRIPLE_DOWN, SYSTEM_ERROR, SABOTAGE)
   - Shows founder fact if BACKGROUND_CHECK is activated
   - Power-up state tracked throughout investment flow

3. **Investment History**:
   - Shows which power-up was used for each investment

### Admin Dashboard (`/app/admin/page.tsx`)
1. **Startup Creation Form**:
   - New "Founder Fact" textarea field
   - Optional field for Background Check power-up

2. **Team Display**:
   - Shows each team's assigned power-up
   - Shows power-up usage status

## Usage Flow Examples

### Example 1: Triple Down
1. Team clicks "Use Power-up" button on their power-up display
2. Yellow indicator appears showing "Triple Down Active!"
3. Team selects a startup to invest in
4. Enters investment amount
5. Clicks "Seed"
6. When admin sets outcome to SUCCESS: Team receives 3x return (displayed as +$X (3.0x) in history)
7. When admin sets outcome to FAILURE: Team loses 3x investment (displayed as -$X (3.0x) in history)

### Example 2: Background Check
1. Team selects a startup
2. Clicks "Use Power-up" button in power-up display section
3. Founder fact is revealed above the investment form
4. Team makes informed decision
5. Power-up is marked as used

### Example 3: Angel Investor
1. Team clicks "Use Power-up" button (available anytime)
2. $100,000 is immediately added to team balance
3. Power-up is marked as used
4. Balance updates in real-time

## Migration Commands Used

```bash
# Applied the schema changes to the database
npx prisma migrate dev --name add_powerups

# Regenerated Prisma client with new types
npx prisma generate
```

## Testing Checklist

- [ ] New team registration assigns random power-up
- [ ] Power-up displayed on team dashboard
- [ ] Angel Investor adds $100,000 immediately
- [ ] Background Check reveals founder fact
- [ ] Triple Down gives 3x on success, 3x loss on failure
- [ ] System Error refunds 65% on failure
- [ ] Sabotage affects richest team (when implemented)
- [ ] Power-ups can only be used once
- [ ] Admin can add founder facts when creating startups
- [ ] Game reset preserves power-up system

## Notes

### Removed Power-Ups
SABOTAGE and SYSTEM_ERROR were removed to simplify gameplay and focus on the core three power-ups.

### Type Safety
After running `npx prisma generate`, restart your TypeScript language server (in VS Code: Cmd+Shift+P -> "TypeScript: Restart TS Server") to clear type errors.

### Power-up Distribution
With 3 power-ups and teams joining, the distribution is random but fair - each team gets exactly one power-up. If you want to ensure balanced distribution (each power-up assigned once before repeating), you would need to implement a queue-based system.

## Investment History Display

When viewing investment history, the display now correctly shows:
- **Normal Investment Success**: `Profit: +$X (2.0x)`
- **Normal Investment Failure**: `Loss: -$X`
- **Triple Down Success**: `💸 Triple Down Used` + `Profit: +$X (3.0x)`
- **Triple Down Failure**: `💸 Triple Down Used` + `Loss: -$X (3.0x)`

This ensures teams can clearly see the multiplier effect of Triple Down on both wins and losses.
