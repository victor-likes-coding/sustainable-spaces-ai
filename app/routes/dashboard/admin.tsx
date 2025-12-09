import { type LoaderFunctionArgs, type ActionFunctionArgs, redirect } from "react-router";
import { Form, useLoaderData, useNavigation } from "react-router";
import { requireAdmin } from "~/services/auth.server";
import { prisma } from "~/services/db.server";

export async function loader({ request }: LoaderFunctionArgs) {
    await requireAdmin(request);
    const users = await prisma.user.findMany({
        orderBy: { createdAt: "desc" },
    });
    return { users };
}

export async function action({ request }: ActionFunctionArgs) {
    await requireAdmin(request);
    const formData = await request.formData();
    const intent = formData.get("intent");
    const userId = formData.get("userId") as string;
    const newRole = formData.get("role") as string;

    if (intent === "updateRole") {
        await prisma.user.update({
            where: { id: userId },
            data: { role: newRole },
        });
    }

    return null;
}

export default function AdminDashboard() {
    const { users } = useLoaderData<typeof loader>();
    const navigation = useNavigation();
    const isSubmitting = navigation.state === "submitting";

    return (
        <div className="max-w-6xl mx-auto py-10 px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Admin User Management</h1>
            <div className="bg-white dark:bg-slate-800 shadow overflow-hidden sm:rounded-md">
                <ul className="divide-y divide-gray-200 dark:divide-slate-700">
                    {users.map((user) => (
                        <li key={user.id}>
                            <div className="px-4 py-4 sm:px-6 flex items-center justify-between">
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-emerald-600 truncate">{user.name || "No Name"}</p>
                                    <p className="text-sm text-gray-500 truncate">{user.email}</p>
                                    <p className="text-xs text-gray-400 mt-1">Joined: {new Date(user.createdAt).toLocaleDateString()}</p>
                                </div>
                                <div className="flex items-center space-x-4">
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${user.role === "ADMIN" ? "bg-purple-100 text-purple-800" :
                                            user.role === "STAFF" ? "bg-blue-100 text-blue-800" :
                                                "bg-gray-100 text-gray-800"
                                        }`}>
                                        {user.role}
                                    </span>

                                    <Form method="post" className="flex items-center space-x-2">
                                        <input type="hidden" name="intent" value="updateRole" />
                                        <input type="hidden" name="userId" value={user.id} />
                                        <select
                                            name="role"
                                            defaultValue={user.role}
                                            className="block w-32 pl-3 pr-10 py-1 text-base border-gray-300 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm rounded-md dark:bg-slate-700 dark:text-white"
                                        >
                                            <option value="RENTER">Renter</option>
                                            <option value="HOMEOWNER">Homeowner</option>
                                            <option value="STAFF">Staff</option>
                                            <option value="ADMIN">Admin</option>
                                        </select>
                                        <button
                                            type="submit"
                                            disabled={isSubmitting}
                                            className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded shadow-sm text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 disabled:opacity-50"
                                        >
                                            Save
                                        </button>
                                    </Form>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
