import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
    console.log("🌱 Seeding for verification testing...");

    // Create Admin
    const email = "admin@example.com";
    const hashedPassword = await bcrypt.hash("password123", 10);

    const admin = await prisma.user.upsert({
        where: { email },
        update: { role: "ADMIN" },
        create: {
            email,
            passwordHash: hashedPassword,
            name: "Admin User",
            role: "ADMIN"
        }
    });
    console.log(`👤 Admin ensured: ${admin.email}`);

    // Create Property Owner
    const ownerEmail = "owner@example.com";
    const owner = await prisma.user.upsert({
        where: { email: ownerEmail },
        update: {},
        create: {
            email: ownerEmail,
            passwordHash: hashedPassword,
            name: "Property Owner",
            role: "HOMEOWNER"
        }
    });

    // Create Pending Property
    const property = await prisma.property.create({
        data: {
            ownerId: owner.id,
            address: "123 Verification Lane",
            city: "Test City",
            state: "TC",
            zip: "12345",
            rentAmount: 1500,
            description: "A lovely test property waiting for verification.",
            verificationStatus: "PENDING",
            documents: JSON.stringify([
                { type: "Deed", url: "https://example.com/deed.pdf", uploadedAt: new Date().toISOString() },
                { type: "ID", url: "https://example.com/id.jpg", uploadedAt: new Date().toISOString() }
            ])
        }
    });
    console.log(`🏠 Created pending property: ${property.address}`);
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
