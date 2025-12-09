import { Link, useLoaderData } from "react-router";
import { prisma } from "~/services/db.server";
import { getUser } from "~/services/auth.server";
import type { Route } from "./+types/list";

// Loader to fetch properties and check user role
export async function loader({ request }: Route.LoaderArgs) {
    const user = await getUser(request);
    const properties = await prisma.property.findMany({
        where: { status: "ACTIVE" },
        include: { owner: true },
        orderBy: { createdAt: "desc" },
    });
    return { properties, user };
}

export default function PropertyList() {
    const { properties, user } = useLoaderData<typeof loader>();

    return (
        <div>
            <div className="md:flex md:items-center md:justify-between mb-6">
                <div className="min-w-0 flex-1">
                    <h2 className="text-2xl font-bold leading-7 text-gray-900 dark:text-slate-100 sm:truncate sm:text-3xl sm:tracking-tight">
                        Available Properties
                    </h2>

                </div>
                <div className="mt-4 flex md:ml-4 md:mt-0">
                    {user?.role === "HOMEOWNER" && (
                        <Link
                            to="/dashboard/property/add"
                            className="ml-3 inline-flex items-center rounded-md bg-emerald-600 px-3 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                        >
                            List a Property
                        </Link>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {properties.map((property) => (
                    <div key={property.id} className="bg-white dark:bg-slate-800 overflow-hidden shadow rounded-lg border border-gray-200 dark:border-slate-700">
                        <div className="h-48 w-full bg-gray-200 dark:bg-slate-700 flex items-center justify-center">
                            {property.images ? (
                                <img src={JSON.parse(property.images)[0]} alt={property.address} className="h-full w-full object-cover" />
                            ) : (
                                <span className="text-gray-400">No Image</span>
                            )}
                        </div>
                        <div className="px-4 py-5 sm:p-6">
                            <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-slate-100">
                                {property.address}
                            </h3>
                            <p className="mt-1 max-w-2xl text-sm text-gray-500 dark:text-slate-400">
                                {property.city}, {property.state} {property.zip}
                            </p>
                            <div className="mt-4 flex items-baseline text-2xl font-semibold text-emerald-600 dark:text-emerald-500">
                                ${property.rentAmount}
                                <span className="ml-1 text-base font-medium text-gray-500 dark:text-slate-400">/mo</span>
                            </div>
                            <p className="mt-2 text-sm text-gray-500 dark:text-slate-400 line-clamp-2">
                                {property.description}
                            </p>
                        </div>
                        <div className="bg-gray-50 dark:bg-slate-900 px-4 py-4 sm:px-6">
                            <Link to={`/dashboard/property/${property.id}`} className="text-sm font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400">
                                View Details
                            </Link>
                        </div>
                    </div>
                ))
                }
                {
                    properties.length === 0 && (
                        <div className="col-span-full text-center text-gray-500 py-12">
                            No properties available at the moment.
                        </div>
                    )
                }
            </div >
        </div >
    );
}
