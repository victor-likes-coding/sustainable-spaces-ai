import { redirect } from "react-router";
import bcrypt from "bcryptjs";
import { prisma } from "./db.server";
import { commitSession, destroySession, getSession } from "./session.server";

export async function register({ email, password, role, name }: any) {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
        return { error: "User already exists" };
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
        data: { email, passwordHash, role, name },
    });
    return { user };
}

export async function login({ email, password }: any) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return { error: "Invalid email or password" };

    const isCorrectPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isCorrectPassword) return { error: "Invalid email or password" };

    return { user };
}

export async function createUserSession(userId: string, redirectTo: string) {
    const session = await getSession();
    session.set("userId", userId);
    return redirect(redirectTo, {
        headers: {
            "Set-Cookie": await commitSession(session),
        },
    });
}

export async function logout(request: Request) {
    const session = await getSession(request.headers.get("Cookie"));
    return redirect("/", {
        headers: {
            "Set-Cookie": await destroySession(session),
        },
    });
}

export async function getUserId(request: Request) {
    const session = await getSession(request.headers.get("Cookie"));
    const userId = session.get("userId");
    if (!userId || typeof userId !== "string") return null;
    return userId;
}

export async function getUser(request: Request) {
    const userId = await getUserId(request);
    if (!userId) return null;

    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, email: true, name: true, role: true },
        });
        return user;
    } catch {
        throw logout(request);
    }
}

export async function requireUser(request: Request) {
    const userId = await getUserId(request);
    if (!userId) {
        throw redirect("/login");
    } else {
        // optional: verify user exists in db
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) {
            throw await logout(request);
        }
        return user;
    }
}

export async function requireAdmin(request: Request) {
    const user = await requireUser(request);
    if (user.role !== "ADMIN") {
        throw new Response("Forbidden: Admin access required", { status: 403 });
    }
    return user;
}

export async function requireStaff(request: Request) {
    const user = await requireUser(request);
    if (user.role !== "ADMIN" && user.role !== "STAFF") {
        throw new Response("Forbidden: Staff access required", { status: 403 });
    }
    return user;
}
