import { Link, useLoaderData } from "react-router";
import { prisma } from "~/services/db.server";
import { requireUser } from "~/services/auth.server";
import type { Route } from "./+types/detail";

export async function loader({ request, params }: Route.LoaderArgs) {
    const currentUser = await requireUser(request);
    const userToView = await prisma.user.findUnique({
        where: { id: params.id }
    });

    if (!userToView) {
        throw new Response("User Not Found", { status: 404 });
    }

    const isOwnProfile = currentUser.id === userToView.id;

    return { user: userToView, isOwnProfile };
}

export default function UserDetail() {
    const { user, isOwnProfile } = useLoaderData<typeof loader>();

    return (
        <div className="bg-white dark:bg-slate-800 shadow overflow-hidden sm:rounded-lg">
            <div className="px-4 py-5 sm:px-6 flex justify-between items-center">
                <div>
                    <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white">User Profile</h3>
                    <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-gray-400">Personal details and application.</p>
                </div>

                {isOwnProfile && (
                    <div className="flex space-x-2">
                        <Link to={`/dashboard/user/${user.id}/edit`} className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none">
                            Edit Profile
                        </Link>
                        {user.role === "HOMEOWNER" && (
                            <Link to={`/dashboard/user/${user.id}/property`} className="inline-flex items-center px-3 py-2 border border-emerald-600 shadow-sm text-sm leading-4 font-medium rounded-md text-emerald-600 bg-white hover:bg-emerald-50 focus:outline-none">
                                My Properties
                            </Link>
                        )}
                    </div>
                )}
            </div>
            <div className="border-t border-gray-200 dark:border-slate-700">
                <dl>
                    <div className="bg-gray-50 dark:bg-slate-900 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                        <dt className="text-sm font-medium text-gray-500 dark:text-slate-400">Full name</dt>
                        <dd className="mt-1 text-sm text-gray-900 dark:text-slate-100 sm:mt-0 sm:col-span-2">{user.name || "N/A"}</dd>
                    </div>
                    <div className="bg-white dark:bg-slate-800 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                        <dt className="text-sm font-medium text-gray-500 dark:text-slate-400">Email address</dt>
                        <dd className="mt-1 text-sm text-gray-900 dark:text-slate-100 sm:mt-0 sm:col-span-2">{user.email}</dd>
                    </div>
                    <div className="bg-gray-50 dark:bg-slate-900 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                        <dt className="text-sm font-medium text-gray-500 dark:text-slate-400">Role</dt>
                        <dd className="mt-1 text-sm text-gray-900 dark:text-slate-100 sm:mt-0 sm:col-span-2">{user.role}</dd>
                    </div>
                    <div className="bg-white dark:bg-slate-800 px-4 py-5 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-6">
                        <dt className="text-sm font-medium text-gray-500 dark:text-slate-400">Member since</dt>
                        <dd className="mt-1 text-sm text-gray-900 dark:text-slate-100 sm:mt-0 sm:col-span-2">{new Date(user.createdAt).toLocaleDateString()}</dd>
                    </div>
                </dl>
            </div>
        </div>
    );
}
