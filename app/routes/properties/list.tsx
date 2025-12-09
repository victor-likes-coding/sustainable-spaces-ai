import { Link, useLoaderData } from "react-router";
import { useState } from "react";
import { prisma } from "~/services/db.server";
import { getUser } from "~/services/auth.server";
import type { Route } from "./+types/list";


// Loader to fetch properties and check user role
// Loader to fetch properties and check user role
export async function loader({ request }: Route.LoaderArgs) {
    const user = await getUser(request);

    // Fetch ALL properties for this user (Status filtering happens in UI or specific query if needed)
    // Actually, for "My Properties", we want everything owned by user.
    // If it's a general list, we only want active.
    // But this route seems to be used as "My Properties" for owners?
    // Wait, the existing loader used `where: { status: "ACTIVE" }` which implies it was a general feed?
    // BUT detail page checked `property.ownerId !== user.id`.
    // Let's clarify: The route is `/dashboard/property`. If this is "My Properties", it should only show mine.
    // If this is the marketplace, it should show all active.
    // The user asked for "Homeowner should have a tab on their properties page to show inactive listings".
    // This implies `/dashboard/property` is predominantly for the homeowner to manage THEIR properties.
    // AND "I also want a new sidebar item "Looking to Rent" ... this will display all active listings".
    // So `list.tsx` is likely "My Properties" now.

    // Let's switch this to be Owner-focused if user is owner, or just fetch all for now and client-filter?
    // To support the new "Marketplace" request separately, I will assume THIS file `list.tsx` is "My Properties".
    // So I will filter by `ownerId: user.id` (if user exists).

    // Correction: The current codebase treats `list.tsx` as the main feed.
    // I need to change `list.tsx` to be "My Properties" primarily for Owners, or mixed?
    // Actually, let's keep `list.tsx` as "My Properties" for now since the prompt says "Homeowner should have a tab on their properties page".

    let properties = [];
    if (user) {
        properties = await prisma.property.findMany({
            where: { ownerId: user.id }, // Fetch ALL properties for this user
            include: { owner: true },
            orderBy: { createdAt: "desc" },
        });
    } else {
        // Fallback for Guests or if logic changes
        properties = await prisma.property.findMany({
            where: { status: "ACTIVE" },
            include: { owner: true },
            orderBy: { createdAt: "desc" },
        });
    }

    // Mock Data (if empty and user exists) - adapting mock data to have statuses
    if (properties.length === 0 && user) {
        properties = [
            {
                id: 'mock-1',
                ownerId: user.id,
                address: '123 Maple Avenue',
                city: 'Springfield',
                state: 'IL',
                zip: '62704',
                rentAmount: 1450,
                description: 'Charming 2-bedroom bungalow.',
                images: JSON.stringify(['https://images.unsplash.com/photo-1568605114967-8130f3a36994']),
                status: 'ACTIVE',
                bedrooms: 2, bathrooms: 1, sqFt: 1200, garage: 1,
                createdAt: new Date(), updatedAt: new Date(), owner: user
            },
            {
                id: 'mock-2',
                ownerId: user.id,
                address: '450 Highland Drive',
                city: 'Seattle',
                state: 'WA',
                zip: '98109',
                rentAmount: 2800,
                description: 'Modern downtown apartment.',
                images: JSON.stringify(['https://images.unsplash.com/photo-1512917774080-9991f1c4c750']),
                status: 'RENTING',
                bedrooms: 1, bathrooms: 1, sqFt: 850, garage: 0,
                createdAt: new Date(), updatedAt: new Date(), owner: user
            },
            {
                id: 'mock-3',
                ownerId: user.id,
                address: 'Inactive Condo',
                city: 'Miami',
                state: 'FL',
                zip: '33101',
                rentAmount: 3200,
                description: 'Renovating currently.',
                images: JSON.stringify(['https://images.unsplash.com/photo-1570129477492-45c003edd2be']),
                status: 'INACTIVE',
                bedrooms: 3, bathrooms: 2, sqFt: 1800, garage: 2,
                createdAt: new Date(), updatedAt: new Date(), owner: user
            }
        ] as any;
    }

    return { properties, user };
}

export default function PropertyList() {
    const { properties, user } = useLoaderData<typeof loader>();
    const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'RENTING' | 'INACTIVE'>('ALL'); // React import needed

    const filteredProperties = properties.filter((p) => {
        if (filter === 'ALL') return true;
        return p.status === filter;
    });

    return (
        <div className="max-w-5xl mx-auto animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
                <div className="flex space-x-1 bg-gray-100 dark:bg-slate-700 p-1 rounded-lg">
                    {['ALL', 'ACTIVE', 'RENTING', 'INACTIVE'].map((tab) => (
                        <button
                            key={tab}
                            onClick={() => setFilter(tab as any)}
                            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${filter === tab
                                ? 'bg-white dark:bg-slate-600 text-gray-900 dark:text-white shadow-sm'
                                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                                }`}
                        >
                            {tab.charAt(0) + tab.slice(1).toLowerCase()}
                        </button>
                    ))}
                </div>

                {user && (
                    <Link
                        to="/dashboard/property/add" // Updated path to strictly /add just in case, though route file says properties/new
                        // The file structure has properties/new.tsx but route config might map properties/add -> new.
                        // Wait, previous file list said `app/routes/properties/new.tsx` exists? 
                        // Actually in previous turn I saw `add.tsx` rename referenced.
                        // Let's stick to what was there or standard. User used `/dashboard/property/add` in Link before.
                        className="inline-flex items-center rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-md hover:bg-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 transition-colors"
                    >
                        + List New Property
                    </Link>
                )}
            </div>

            <div className="space-y-6">
                {filteredProperties.map((property) => (
                    <div key={property.id} className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-gray-200 dark:border-slate-700 flex flex-col sm:flex-row h-auto sm:h-56 transition-all hover:shadow-xl hover:border-emerald-200 dark:hover:border-slate-600 relative overflow-hidden">
                        {/* Image Section */}
                        <div className="w-full sm:w-1/3 relative bg-gray-200 dark:bg-slate-700">
                            {property.images ? (
                                <img
                                    src={JSON.parse(property.images)[0]}
                                    alt={property.address}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="h-full w-full flex items-center justify-center text-gray-400">
                                    <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                </div>
                            )}
                            <div className="absolute top-3 left-3">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium shadow-sm ${property.status === 'ACTIVE' ? 'bg-green-100 text-green-800 dark:bg-green-900/80 dark:text-green-100' :
                                    property.status === 'RENTING' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/80 dark:text-blue-100' :
                                        'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                                    }`}>
                                    {property.status === 'ACTIVE' ? 'Vacant' : property.status.charAt(0) + property.status.slice(1).toLowerCase()}
                                </span>
                            </div>
                        </div>

                        {/* Details Section */}
                        <div className="flex-1 p-6 flex flex-col justify-between">
                            <div>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-900 dark:text-white truncate">
                                            {property.address}
                                        </h3>
                                        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                                            {property.city}, {property.state} {property.zip}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-500">
                                            ${property.rentAmount.toLocaleString()}
                                        </div>
                                        <div className="text-xs text-gray-500 dark:text-slate-500 font-medium uppercase tracking-wide"> / Month </div>
                                    </div>
                                </div>
                                <p className="mt-4 text-sm text-gray-600 dark:text-slate-300 line-clamp-2">
                                    {property.description || "No description provided."}
                                </p>
                            </div>

                            <div className="mt-6 flex items-center justify-between">
                                <Link
                                    to={`/dashboard/property/${property.id}`}
                                    className="text-sm font-medium text-emerald-600 hover:text-emerald-500 dark:text-emerald-400 flex items-center group"
                                >
                                    View Details
                                    <span className="ml-1 group-hover:translate-x-1 transition-transform">→</span>
                                </Link>

                                {/* Manage Actions */}
                                {/* Manage Actions for Owners */}
                                {user?.id === property.ownerId && (
                                    <details className="relative group/dropdown">
                                        <summary className="list-none cursor-pointer inline-flex items-center px-4 py-2 border border-gray-300 dark:border-slate-600 shadow-sm text-sm font-medium rounded-md text-gray-700 dark:text-slate-200 bg-white dark:bg-slate-700 hover:bg-gray-50 dark:hover:bg-slate-600 focus:outline-none">
                                            Manage
                                            <svg className="ml-2 -mr-1 h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                                            </svg>
                                        </summary>
                                        <div className="absolute right-0 bottom-full sm:bottom-auto sm:top-full mt-2 w-48 rounded-md shadow-lg bg-white dark:bg-slate-700 ring-1 ring-black ring-opacity-5 focus:outline-none z-50 overflow-hidden">
                                            <div className="py-1">
                                                <Link
                                                    to={`/dashboard/property/${property.id}/edit`}
                                                    className="block px-4 py-2 text-sm text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-600"
                                                >
                                                    ✏️ Edit Listing
                                                </Link>
                                                {property.status !== 'RENTING' && property.status !== 'INACTIVE' && (
                                                    <Link
                                                        to={`/dashboard/property/${property.id}/delete`}
                                                        className="block px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                                                    >
                                                        🚫 Deactivate
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    </details>
                                )}

                                {/* Apply Button for Non-Owners */}
                                {(!user || user.id !== property.ownerId) && (
                                    <Link
                                        to={`/dashboard/property/${property.id}`}
                                        className="inline-flex items-center px-4 py-2 border border-emerald-600 shadow-sm text-sm font-medium rounded-md text-emerald-600 bg-white dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-colors"
                                    >
                                        Apply to Rent
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {filteredProperties.length === 0 && (
                <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 mt-8">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                    <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No properties</h3>
                    <p className="text-gray-500 dark:text-gray-400">No properties found in this category.</p>
                    <div className="mt-6">
                        {user && (
                            <Link
                                to="/dashboard/property/add"
                                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500"
                            >
                                + List New Property
                            </Link>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
