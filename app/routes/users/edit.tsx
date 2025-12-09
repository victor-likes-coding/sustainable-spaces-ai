import { redirect, Form, useLoaderData, useNavigation, useActionData, Link } from "react-router";
import { prisma } from "~/services/db.server";
import { requireUser } from "~/services/auth.server";
import type { Route } from "./+types/edit";

export async function loader({ request, params }: Route.LoaderArgs) {
    const currentUser = await requireUser(request);
    if (currentUser.id !== params.id) {
        throw new Response("Unauthorized", { status: 401 });
    }
    return { user: currentUser };
}

export async function action({ request, params }: Route.ActionArgs) {
    const currentUser = await requireUser(request);
    if (currentUser.id !== params.id) {
        throw new Response("Unauthorized", { status: 401 });
    }

    const formData = await request.formData();
    const name = formData.get("name");

    if (typeof name !== "string" || name.length === 0) {
        return { error: "Name is required" };
    }

    await prisma.user.update({
        where: { id: currentUser.id },
        data: { name }
    });

    return redirect(`/user/${currentUser.id}`);
}

export default function EditUser() {
    const { user } = useLoaderData<typeof loader>();
    const actionData = useActionData<typeof action>();
    const navigation = useNavigation();
    const isSubmitting = navigation.state === "submitting";

    return (
        <div className="max-w-2xl mx-auto bg-white dark:bg-slate-800 shadow sm:rounded-lg">
            <div className="px-4 py-5 sm:p-6">
                <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-slate-100">Edit Profile</h3>

                <Form method="post" className="mt-5 space-y-6">
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-slate-300">Full Name</label>
                        <div className="mt-1">
                            <input
                                type="text"
                                name="name"
                                id="name"
                                defaultValue={user.name || ""}
                                required
                                className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border-gray-300 dark:border-gray-600 rounded-md py-2 px-3 border dark:bg-gray-700 dark:text-white"
                            />
                        </div>
                    </div>


                    {actionData?.error && (
                        <div className="text-red-500 text-sm">{actionData.error}</div>
                    )}

                    <div className="flex justify-end space-x-3">
                        <Link to={`/user/${user.id}`} className="bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500">
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50"
                        >
                            {isSubmitting ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </Form>
            </div>
        </div>
    );
}
