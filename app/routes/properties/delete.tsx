import { redirect } from "react-router";
import { prisma } from "~/services/db.server";
import { requireUser } from "~/services/auth.server";
import type { Route } from "./+types/delete";

export async function action({ request, params }: Route.ActionArgs) {
    const user = await requireUser(request);

    const property = await prisma.property.findUnique({ where: { id: params.id } });
    if (!property) throw new Response("Not Found", { status: 404 });

    if (property.ownerId !== user.id) {
        throw new Response("Unauthorized", { status: 401 });
    }

    // "Removes property / mark as inactive" - Let's delete for MVP simplicity as determined in plan
    await prisma.property.delete({
        where: { id: params.id }
    });

    return redirect("/property");
}

export async function loader() {
    // Resource routes usually don't need a loader if they are only for actions, 
    // but if someone navigates here directly, redirect them.
    return redirect("/property");
}
