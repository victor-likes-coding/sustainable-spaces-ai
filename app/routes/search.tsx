import { useLoaderData, Form, Link } from "react-router";
import { prisma } from "~/services/db.server";
import { useState } from "react";
import type { Route } from "./+types/search";

export async function loader({ request }: Route.LoaderArgs) {
    const url = new URL(request.url);
    const q = url.searchParams.get("q") || ""; // City or Zip

    // Basic filter logic
    const where: any = {
        status: "ACTIVE"
    };

    if (q) {
        where.OR = [
            { city: { contains: q } }, // Case insensitive usually depends on DB collation or Prisma mode
            { zip: { contains: q } }
        ];
    }

    const properties = await prisma.property.findMany({
        where: where,
        orderBy: { createdAt: "desc" },
        include: { owner: true }
    });

    return { properties, q };
}

export default function Search() {
    const { properties, q } = useLoaderData<typeof loader>();
    const [searchTerm, setSearchTerm] = useState(q);

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Find a Home</h1>

            {/* Search Bar */}
            <Form method="get" className="mb-8">
                <div className="flex gap-4 max-w-2xl">
                    <div className="relative flex-1">
                        <input
                            type="text"
                            name="q"
                            placeholder="Search by City or Zip Code..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-300 dark:border-slate-600 shadow-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 dark:bg-slate-700 dark:text-white"
                        />
                        <div className="absolute left-3 top-3.5 text-gray-400">
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                        </div>
                    </div>
                    <button type="submit" className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-md">
                        Search
                    </button>
                </div>
            </Form>

            {/* Filters (Visual Only for MVP) */}
            <div className="flex gap-4 mb-8 overflow-x-auto pb-2">
                {['Price', 'Bedrooms', 'Bathrooms', 'Amenities', 'Move-in Date'].map(filter => (
                    <button key={filter} className="px-4 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded-full text-sm font-medium text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-700 whitespace-nowrap">
                        {filter} ▾
                    </button>
                ))}
            </div>

            {/* Results Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {properties.map(property => (
                    <Link to={`/dashboard/property/${property.id}`} key={property.id} className="group bg-white dark:bg-slate-800 rounded-2xl shadow-lg border border-gray-100 dark:border-slate-700 overflow-hidden hover:shadow-xl transition-all hover:-translate-y-1">
                        <div className="relative h-64 bg-gray-200 dark:bg-slate-700">
                            {property.images ? (
                                <img
                                    src={JSON.parse(property.images)[0]}
                                    alt={property.address}
                                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                            ) : (
                                <div className="h-full w-full flex items-center justify-center text-gray-400">No Image</div>
                            )}
                            <div className="absolute top-4 right-4 bg-white/90 dark:bg-slate-800/90 backdrop-blur px-3 py-1 rounded-full text-sm font-bold text-emerald-600 shadow-sm">
                                ${property.rentAmount.toLocaleString()}/mo
                            </div>
                        </div>
                        <div className="p-5">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-1 truncate">{property.address}</h3>
                            <p className="text-gray-500 dark:text-slate-400 text-sm mb-4">{property.city}, {property.state}</p>

                            <div className="flex justify-between items-center text-sm text-gray-600 dark:text-slate-300 border-t border-gray-100 dark:border-slate-700 pt-4">
                                <div className="flex items-center gap-1">
                                    <span>🛏️</span> {property.bedrooms} Beds
                                </div>
                                <div className="flex items-center gap-1">
                                    <span>🚿</span> {property.bathrooms} Baths
                                </div>
                                <div className="flex items-center gap-1">
                                    <span>📏</span> {property.sqFt} sqft
                                </div>
                            </div>
                        </div>
                    </Link>
                ))}
            </div>

            {properties.length === 0 && (
                <div className="text-center py-20">
                    <div className="inline-block p-4 rounded-full bg-gray-100 dark:bg-slate-800 mb-4">
                        <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-white">No homes found</h3>
                    <p className="text-gray-500 dark:text-slate-400">Try adjusting your search terms.</p>
                </div>
            )}
        </div>
    );
}
