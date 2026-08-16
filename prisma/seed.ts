import { db } from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { EQUIPMENTS, INTERVENTION_TYPES, SUBSTATIONS } from '@/lib/reference-data'

async function main() {
  console.log('Seeding Amendis Smart Logbook database...')

  // Substations
  for (const name of SUBSTATIONS) {
    const existing = await db.substation.findFirst({ where: { name } })
    if (!existing) {
      await db.substation.create({ data: { name } })
    }
  }

  // Equipments
  for (const name of EQUIPMENTS) {
    const existing = await db.equipment.findFirst({ where: { name } })
    if (!existing) {
      await db.equipment.create({ data: { name } })
    }
  }

  // Demo users
  const demoUsers = [
    {
      fullName: 'Chef Amendis',
      firstName: 'Amendis',
      lastName: 'Chef',
      loginId: 'Chef Amendis',
      username: 'chef1',
      password: 'Chef1234',
      role: 'CHEF' as const,
    },
    {
      fullName: 'Opérateur Un',
      firstName: 'Un',
      lastName: 'Opérateur',
      loginId: 'Opérateur Un',
      username: 'operateur1',
      password: 'Operateur123',
      role: 'OPERATOR' as const,
    },
    {
      fullName: 'Opérateur Deux',
      firstName: 'Deux',
      lastName: 'Opérateur',
      loginId: 'Opérateur Deux',
      username: 'operateur2',
      password: 'Operateur123',
      role: 'OPERATOR' as const,
    },
  ]

  for (const u of demoUsers) {
    const existing = await db.user.findFirst({ where: { OR: [{ username: u.username }, { loginId: u.loginId }] } })
    if (!existing) {
      await db.user.create({
        data: {
          fullName: u.fullName,
          firstName: u.firstName,
          lastName: u.lastName,
          loginId: u.loginId,
          username: u.username,
          passwordHash: hashPassword(u.password),
          role: u.role,
          isActive: true,
        },
      })
    }
  }

  // Demo intervention
  const interventionCount = await db.intervention.count()
  if (interventionCount === 0) {
    const operator = await db.user.findFirst({ where: { username: 'operateur1' } })
    const substation = await db.substation.findFirst({ where: { name: 'Poste Al Qods' } })
    const equipment = await db.equipment.findFirst()
    if (operator && substation && equipment) {
      const year = new Date().getFullYear()
      await db.intervention.create({
        data: {
          interventionReference: `INT-${year}-000001`,
          date: new Date(),
          startTime: '10:15',
          endTime: '11:00',
          operatorId: operator.id,
          substationId: substation.id,
          equipmentId: equipment.id,
          priority: 'Élevé',
          type: INTERVENTION_TYPES[0],
          description: 'Donnée de démonstration : contrôle visuel et vérification opérationnelle.',
          actionsTaken: 'Donnée de démonstration : inspection terminée.',
          status: 'COMPLETED',
          comments: 'Donnée de démonstration, supprimable pour la production.',
        },
      })
    }
  }

  console.log('Seed complete.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
