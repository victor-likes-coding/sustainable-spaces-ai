import { useLoaderData, redirect } from "react-router";
import { prisma } from "~/services/db.server";
import { getUser } from "~/services/auth.server";
import { useState } from "react";
import type { Route } from "./+types/tenants";

export async function loader({ request }: Route.LoaderArgs) {
    const user = await getUser(request);
    if (!user) throw redirect("/login");

    const rentedProperties = await prisma.property.findMany({
        where: {
            ownerId: user.id,
            status: "RENTING"
        },
        include: {
            rentRequests: {
                where: { status: "APPROVED" },
                include: { renter: true }
            }
        }
    });

    return { rentedProperties };
}

export default function Tenants() {
    const { rentedProperties } = useLoaderData<typeof loader>();

    return (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">My Tenants</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {rentedProperties.length > 0 ? (
                    rentedProperties.map((property) => {
                        // Assuming one active tenant per property for MVP
                        const tenantRequest = property.rentRequests[0];
                        const tenant = tenantRequest?.renter;

                        if (!tenant) return null;

                        return (
                            <TenantCard key={property.id} property={property} tenant={tenant} />
                        );
                    })
                ) : (
                    <div className="col-span-1 md:col-span-2 text-center py-12 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
                        <div className="inline-block p-4 rounded-full bg-gray-100 dark:bg-slate-700 mb-4">
                            <svg className="mx-auto h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                            </svg>
                        </div>
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white">No active tenants</h3>
                        <p className="mt-2 text-gray-500 dark:text-gray-400">Properties that are currently rented will appear here.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

function TenantCard({ property, tenant }: { property: any, tenant: any }) {
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-md border border-gray-200 dark:border-slate-700 overflow-visible relative">
            <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center space-x-4">
                        <div className="h-12 w-12 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-lg">
                            {tenant.name?.[0] || 'T'}
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-lg font-bold text-gray-900 dark:text-white truncate">{tenant.name || 'Tenant'}</h3>
                            <div className="flex items-center text-sm text-gray-500 dark:text-slate-400 mt-0.5">
                                <svg className="w-3.5 h-3.5 mr-1 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span className="truncate">{property.address}</span>
                            </div>
                        </div>
                    </div>

                    {/* Settings Dropdown */}
                    <div className="relative">
                        <button
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-500 dark:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            aria-label="Manage Tenant"
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v.01M12 12v.01M12 18v.01" />
                            </svg>
                        </button>

                        {isMenuOpen && (
                            <>
                                <div className="fixed inset-0 z-10 cursor-default" onClick={() => setIsMenuOpen(false)}></div>
                                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-gray-100 dark:border-slate-600 z-20 py-1 animate-fade-in origin-top-right">
                                    <a href={`mailto:${tenant.email}`} className="block w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700 font-medium">
                                        Email Tenant
                                    </a>
                                    <button onClick={() => { setIsMenuOpen(false); alert("Rent request sent!"); }} className="block w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-700 font-medium">
                                        Request Payment
                                    </button>
                                    <div className="border-t border-gray-100 dark:border-slate-700 my-1"></div>
                                    <button onClick={() => { setIsMenuOpen(false); alert("Contact support for eviction."); }} className="block w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 font-medium">
                                        Evict Tenant
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 dark:bg-slate-700/30 rounded-lg border border-gray-100 dark:border-slate-700/50">
                        <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold tracking-wider mb-1">Status</p>
                        <div className="flex items-center text-emerald-600 dark:text-emerald-400 font-bold">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2 shadow-sm"></span>
                            Paid on Time
                        </div>
                    </div>
                    <div className="p-4 bg-gray-50 dark:bg-slate-700/30 rounded-lg border border-gray-100 dark:border-slate-700/50">
                        <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold tracking-wider mb-1">Lease Ends</p>
                        <p className="text-gray-900 dark:text-white font-bold">Dec 31, 2025</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
