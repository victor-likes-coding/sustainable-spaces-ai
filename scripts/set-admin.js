import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
    const args = process.argv.slice(2);
    const email = args[0];
    const role = args[1]?.toUpperCase();

    if (!email || !role) {
        console.error("Usage: node scripts/set-admin.js <email> <role>");
        console.error("Roles: ADMIN, STAFF, HOMEOWNER, RENTER");
        process.exit(1);
    }

    const validRoles = ["ADMIN", "STAFF", "HOMEOWNER", "RENTER"];
    if (!validRoles.includes(role)) {
        console.error(`Invalid role. Allowed roles: ${validRoles.join(", ")}`);
        process.exit(1);
    }

    try {
        const user = await prisma.user.update({
            where: { email },
            data: { role },
        });

        console.log(`✅ Successfully updated user ${user.email} to role ${user.role}`);
    } catch (error) {
        if (error.code === 'P2025') {
            console.error(`❌ User with email ${email} not found.`);
        } else {
            console.error("❌ An error occurred:", error);
        }
    } finally {
        await prisma.$disconnect();
    }
}

main();
