import { Link, useLoaderData } from "react-router";
import { prisma } from "~/services/db.server";
import { requireUser } from "~/services/auth.server";
import type { Route } from "./+types/properties";

export async function loader({ request, params }: Route.LoaderArgs) {
    const currentUser = await requireUser(request);

    // Check if viewing own properties or if we want to allow public profile properties?
    // Requirement says "/user/$id/property - View all properties belonging to user"
    // Usually this is public, but let's just make sure the user exists first.

    const user = await prisma.user.findUnique({ where: { id: params.id } });
    if (!user) throw new Response("User Not Found", { status: 404 });

    const properties = await prisma.property.findMany({
        where: { ownerId: params.id }, // Show all properties even inactive? Requirement says "view *owned*", usually implies management.
        // But if it's a public profile, only ACTIVE. 
        // Let's assume this is mostly for the owner to manage, but can be viewed by others if active.
        // Actually requirement says "View owned" which is under "Property management" section.
        // Let's filter: if owner viewing, show all. If public, show active only.
        orderBy: { createdAt: "desc" }
    });

    const isOwner = currentUser.id === user.id;
    const filteredProperties = isOwner ? properties : properties.filter(p => p.status === "ACTIVE");

    return { properties: filteredProperties, isOwner, ownerName: user.name };
}

export default function UserProperties() {
    const { properties, isOwner, ownerName } = useLoaderData<typeof loader>();

    return (
        <div>
            <div className="md:flex md:items-center md:justify-between mb-6">
                <div className="min-w-0 flex-1">
                    <h2 className="text-2xl font-bold leading-7 text-gray-900 dark:text-slate-100 sm:truncate sm:text-3xl sm:tracking-tight">
                        {isOwner ? "My Properties" : `Properties by ${ownerName}`}
                    </h2>
                </div>


                {isOwner && (
                    <div className="mt-4 flex md:ml-4 md:mt-0">
                        <Link
                            to="/property/add"
                            className="ml-3 inline-flex items-center rounded-md bg-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                        >
                            Add New Property
                        </Link>
                    </div>
                )}
            </div>

            <div className="bg-white dark:bg-slate-800 shadow overflow-hidden sm:rounded-md">
                <ul className="divide-y divide-gray-200 dark:divide-slate-700">
                    {properties.map((property) => (
                        <li key={property.id}>
                            <Link to={`/property/${property.id}`} className="block hover:bg-gray-50 dark:hover:bg-slate-700">

                                <div className="px-4 py-4 sm:px-6">
                                    <div className="flex items-center justify-between">
                                        <p className="truncate text-sm font-medium text-emerald-600">{property.address}</p>
                                        <div className="ml-2 flex flex-shrink-0">
                                            <p className={`inline-flex rounded-full px-2 text-xs font-semibold leading-5 ${property.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                                {property.status}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="mt-2 sm:flex sm:justify-between">
                                        <div className="sm:flex">
                                            <p className="flex items-center text-sm text-gray-500 dark:text-slate-400">
                                                {property.city}, {property.state}
                                            </p>
                                        </div>
                                        <div className="mt-2 flex items-center text-sm text-gray-500 dark:text-slate-400 sm:mt-0">
                                            <p>
                                                Rent: ${property.rentAmount}/mo
                                            </p>
                                        </div>
                                    </div>

                                </div>
                            </Link>
                        </li>
                    ))}
                    {properties.length === 0 && (
                        <li className="px-4 py-12 text-center text-gray-500">
                            No properties found.
                        </li>
                    )}
                </ul>
            </div>
        </div>
    );
}
