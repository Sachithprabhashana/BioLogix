import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
    const adminCode = process.env.EMERGENCY_ADMIN_CODE || 'EMP001'
    const adminEmail = process.env.EMERGENCY_ADMIN_EMAIL || 'sachith@biologix.com'
    const adminName = process.env.EMERGENCY_ADMIN_NAME || 'Sachith Alagiyawanna'
    const adminPassword = process.env.EMERGENCY_ADMIN_PASSWORD || 'Admin1234'

    const passwordHash = await bcrypt.hash(adminPassword, 12)

    const admin = await prisma.user.upsert({
        where: { employeeCode: adminCode },
        update: {
            email: adminEmail,
            fullName: adminName,
            passwordHash,
            role: 'ADMIN',
        },
        create: {
            employeeCode: adminCode,
            fullName: adminName,
            email: adminEmail,
            passwordHash,
            role: 'ADMIN',
        },
    })

    console.log(`Emergency admin ready: ${admin.employeeCode} (${admin.email})`)
}

main()
    .catch((err) => {
        console.error('Seed failed:', err)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })


    Run the seed script using the following command:
// npx ts-node prisma/seed.ts