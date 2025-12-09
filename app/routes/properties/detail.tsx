import { Link, useLoaderData, Form, redirect } from "react-router";
import { useState, useEffect } from "react";
import { prisma } from "~/services/db.server";
import { getUser } from "~/services/auth.server";
import type { Route } from "./+types/detail";

export async function loader({ request, params }: Route.LoaderArgs) {
    const user = await getUser(request);
    const property = await prisma.property.findUnique({
        where: { id: params.id },
        include: { owner: true }
    });

    // Mock Data Handling
    if (!property && params.id && params.id.startsWith("mock-")) {
        const mockId = params.id;
        let mockProperty = null;

        if (mockId === 'mock-1') {
            mockProperty = {
                id: 'mock-1',
                ownerId: user?.id || 'mock-owner',
                address: '123 Maple Avenue',
                city: 'Springfield',
                state: 'IL',
                zip: '62704',
                rentAmount: 1450,
                description: 'Charming 2-bedroom bungalow with a spacious backyard and modern kitchen. Perfect for a small family or couple.',
                images: JSON.stringify(['https://images.unsplash.com/photo-1568605114967-8130f3a36994?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80']),
                status: 'ACTIVE',
                bedrooms: 2,
                bathrooms: 1,
                sqFt: 1200,
                garage: 1,
                createdAt: new Date(),
                updatedAt: new Date(),
                owner: user || { id: 'mock-owner', name: 'Mock Owner', email: 'mock@example.com' }
            };
        } else if (mockId === 'mock-2') {
            mockProperty = {
                id: 'mock-2',
                ownerId: user?.id || 'mock-owner',
                address: '450 Highland Drive',
                city: 'Seattle',
                state: 'WA',
                zip: '98109',
                rentAmount: 2800,
                description: 'Modern downtown apartment with city views, gym access, and covered parking.',
                images: JSON.stringify(['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80', 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80', 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80']),
                status: 'RENTING',
                bedrooms: 1,
                bathrooms: 1,
                sqFt: 850,
                garage: 0,
                createdAt: new Date(),
                updatedAt: new Date(),
                owner: user || { id: 'mock-owner', name: 'Mock Owner', email: 'mock@example.com' }
            };
        } else if (mockId === 'mock-3') {
            mockProperty = {
                id: 'mock-3',
                ownerId: user?.id || 'mock-owner',
                address: '789 Oak Lane',
                city: 'Austin',
                state: 'TX',
                zip: '78704',
                rentAmount: 1950,
                description: 'Spacious 3-bedroom suburban home near schools and parks. Recently renovated.',
                images: JSON.stringify(['https://images.unsplash.com/photo-1570129477492-45c003edd2be?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80', 'https://images.unsplash.com/photo-1600596542815-27b88e360290?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80', 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80', 'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80']),
                status: 'ACTIVE',
                bedrooms: 3,
                bathrooms: 2,
                sqFt: 1800,
                garage: 2,
                createdAt: new Date(),
                updatedAt: new Date(),
                owner: user || { id: 'mock-owner', name: 'Mock Owner', email: 'mock@example.com' }
            };
        }

        if (mockProperty) {
            // @ts-ignore
            return { property: mockProperty, user };
        }
    }

    if (!property) {
        throw new Response("Not Found", { status: 404 });
    }

    return { property, user };
}

export async function action({ request, params }: Route.ActionArgs) {
    const user = await getUser(request);
    if (!user) throw redirect("/login");

    const property = await prisma.property.findUnique({ where: { id: params.id } });
    if (!property) throw new Response("Not Found", { status: 404 });

    if (property.ownerId !== user.id) {
        throw new Response("Unauthorized", { status: 401 });
    }

    await prisma.property.update({
        where: { id: params.id },
        data: { status: "INACTIVE" }
    });

    await prisma.property.delete({ where: { id: params.id } });

    return redirect("/property");
}

export default function PropertyDetail() {
    const { property, user } = useLoaderData<typeof loader>();
    const isOwner = user?.id === property.ownerId;
    const images = property.images ? JSON.parse(property.images) : [];

    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    const openLightbox = (index: number) => {
        setCurrentImageIndex(index);
        setLightboxOpen(true);
    };

    const closeLightbox = () => {
        setLightboxOpen(false);
    };

    const nextImage = (e: React.MouseEvent) => {
        e.stopPropagation();
        setCurrentImageIndex((prev) => (prev + 1) % images.length);
    };

    const prevImage = (e: React.MouseEvent) => {
        e.stopPropagation();
        setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!lightboxOpen) return;
            if (e.key === 'Escape') closeLightbox();
            if (e.key === 'ArrowRight') setCurrentImageIndex((prev) => (prev + 1) % images.length);
            if (e.key === 'ArrowLeft') setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [lightboxOpen, images.length]);

    // Format helpers
    const formatCurrency = (amount: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount);

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in relative">
            <div className="mb-4">
                <Link to="/dashboard/property" className="inline-flex items-center text-sm text-gray-500 hover:text-emerald-600 dark:text-gray-400 dark:hover:text-emerald-500 transition-colors">
                    <svg className="mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    Back to Properties
                </Link>
            </div>

            {/* Header Section */}
            <div className="flex justify-between items-start mb-6">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white sm:text-4xl tracking-tight">
                        {property.address}
                    </h1>
                    <p className="mt-2 text-lg text-gray-500 dark:text-gray-400">
                        {property.city}, {property.state} {property.zip}
                    </p>
                </div>

                {isOwner && (
                    <div className="flex space-x-3 items-center bg-white dark:bg-slate-800 p-2 rounded-lg shadow-sm border border-gray-200 dark:border-slate-700">
                        <Link
                            to={`/dashboard/property/${property.id}/edit`}
                            className="p-2 text-gray-400 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-500 transition-colors"
                            title="Edit Property"
                        >
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                        </Link>
                        <div className="h-4 w-px bg-gray-300 dark:bg-slate-600"></div>
                        <Form method="post" onSubmit={(e) => !confirm("Are you sure you want to delete this listing?") && e.preventDefault()}>
                            <button
                                type="submit"
                                className="p-2 text-gray-400 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-500 transition-colors"
                                title="Delete Listing"
                            >
                                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                            </button>
                        </Form>
                    </div>
                )}
            </div>

            {/* Image Grid */}
            <div className="mb-8">
                {images.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2 h-[400px] md:h-[500px] rounded-xl overflow-hidden shadow-xl animate-fade-in-up">
                        {/* Main Image */}
                        <div
                            className="md:col-span-2 md:row-span-2 relative cursor-pointer group"
                            onClick={() => openLightbox(0)}
                        >
                            <img
                                src={images[0]}
                                alt="Main property view"
                                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            {/* Gradient overlay instead of solid block */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        </div>

                        {/* Secondary Images */}
                        <div className="hidden md:grid md:col-span-2 md:row-span-2 grid-cols-2 grid-rows-2 gap-2">
                            {images.slice(1, 5).map((img: string, idx: number) => (
                                <div
                                    key={idx}
                                    className="relative cursor-pointer group overflow-hidden"
                                    onClick={() => openLightbox(idx + 1)}
                                >
                                    <img
                                        src={img}
                                        alt={`Property view ${idx + 2}`}
                                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                    />
                                    {/* Gradient overlay instead of solid block */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                                    {/* Show count overlay on the last visible image if there are more */}
                                    {idx === 3 && images.length > 5 && (
                                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white font-bold text-xl backdrop-blur-sm">
                                            +{images.length - 5} More
                                        </div>
                                    )}
                                </div>
                            ))}
                            {/* If fewer than 5 images, fill empty slots with placeholder or nothing */}
                            {[...Array(Math.max(0, 4 - (images.length - 1)))].map((_, i) => (
                                <div key={`placeholder-${i}`} className="bg-gray-100 dark:bg-slate-700 flex items-center justify-center text-gray-400">
                                    <span className="text-xs">No Image</span>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="h-64 md:h-96 w-full bg-gray-100 dark:bg-slate-800 rounded-xl flex items-center justify-center text-gray-400 flex-col">
                        <svg className="h-16 w-16 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>No images available</span>
                    </div>
                )}
            </div>

            {/* Info Grid (Zillow Style) */}
            <div className="flex flex-col md:flex-row gap-8">
                {/* Main Content */}
                <div className="flex-1">
                    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-gray-100 dark:border-slate-700 p-6 mb-8">
                        <div className="flex flex-wrap gap-8 text-center sm:text-left justify-center sm:justify-start">
                            <div className="flex flex-col items-center sm:items-start group cursor-default">
                                <span className="text-3xl font-bold text-gray-900 dark:text-white">
                                    {formatCurrency(property.rentAmount)}
                                </span>
                                <span className="text-sm font-medium text-gray-500 uppercase tracking-wide mt-1">Rent / Month</span>
                            </div>
                            <div className="w-px bg-gray-200 dark:bg-slate-700 hidden sm:block"></div>

                            <div className="flex flex-col items-center sm:items-start group cursor-default">
                                <span className="text-3xl font-bold text-gray-900 dark:text-white">{property.bedrooms}</span>
                                <span className="text-sm font-medium text-gray-500 uppercase tracking-wide mt-1">Bedrooms</span>
                            </div>

                            <div className="w-px bg-gray-200 dark:bg-slate-700 hidden sm:block"></div>

                            <div className="flex flex-col items-center sm:items-start group cursor-default">
                                <span className="text-3xl font-bold text-gray-900 dark:text-white">{property.bathrooms}</span>
                                <span className="text-sm font-medium text-gray-500 uppercase tracking-wide mt-1">Bathrooms</span>
                            </div>

                            <div className="w-px bg-gray-200 dark:bg-slate-700 hidden sm:block"></div>

                            <div className="flex flex-col items-center sm:items-start group cursor-default">
                                <span className="text-3xl font-bold text-gray-900 dark:text-white">{property.sqFt.toLocaleString()}</span>
                                <span className="text-sm font-medium text-gray-500 uppercase tracking-wide mt-1">Living Area</span>
                            </div>

                            <div className="w-px bg-gray-200 dark:bg-slate-700 hidden sm:block"></div>

                            <div className="flex flex-col items-center sm:items-start group cursor-default">
                                <span className="text-3xl font-bold text-gray-900 dark:text-white">{property.garage}</span>
                                <span className="text-sm font-medium text-gray-500 uppercase tracking-wide mt-1">Garage</span>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-gray-100 dark:border-slate-700 p-8">
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">About this home</h2>
                        <p className="text-gray-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap text-lg">
                            {property.description}
                        </p>

                        {!isOwner && (
                            <div className="mt-8 pt-8 border-t border-gray-100 dark:border-slate-700">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Listed by</h3>
                                <div className="flex items-center space-x-4">
                                    <div className="h-12 w-12 rounded-full bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center text-emerald-600 dark:text-emerald-300 font-bold text-xl">
                                        {property.owner?.name?.[0] || 'O'}
                                    </div>
                                    <div>
                                        <p className="text-gray-900 dark:text-white font-medium">{property.owner?.name || 'Homeowner'}</p>
                                        <p className="text-sm text-gray-500">{new Date(property.createdAt).toLocaleDateString()}</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Sidebar / Actions (Rent Button) for Renter view, or Stats for Owner */}
                {!isOwner && (
                    <div className="w-full md:w-80 lg:w-96">
                        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-gray-100 dark:border-slate-700 p-6 sticky top-8">
                            <div className="text-center mb-6">
                                <span className="block text-gray-500 text-sm font-medium mb-1">Monthly Rent</span>
                                <span className="text-4xl font-bold text-emerald-600">{formatCurrency(property.rentAmount)}</span>
                            </div>

                            <Link
                                to={`/dashboard/rental/apply/${property.id}`} // Assuming route exists or will exist
                                className="w-full flex items-center justify-center px-8 py-4 border border-transparent rounded-lg shadow-sm text-lg font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-colors"
                            >
                                Apply Now
                            </Link>

                            <button className="mt-4 w-full flex items-center justify-center px-8 py-4 border border-emerald-600 rounded-lg shadow-sm text-lg font-medium text-emerald-600 bg-transparent hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-colors">
                                Tour this home
                            </button>

                            <p className="mt-4 text-xs text-center text-gray-400">
                                Applications are reviewed directly by the homeowner.
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {/* Lightbox Modal */}
            {lightboxOpen && (
                <div className="fixed inset-0 z-[100] bg-black bg-opacity-95 flex items-center justify-center animate-fade-in" onClick={closeLightbox}>
                    <button
                        onClick={closeLightbox}
                        className="absolute top-4 right-4 p-2 text-white/50 hover:text-white transition-colors"
                    >
                        <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>

                    <button
                        onClick={prevImage}
                        className="absolute left-4 p-4 text-white/50 hover:text-white transition-colors hover:bg-white/10 rounded-full"
                    >
                        <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                    </button>

                    <img
                        src={images[currentImageIndex]}
                        alt={`Fullscreen view ${currentImageIndex + 1}`}
                        className="max-h-[90vh] max-w-[90vw] object-contain shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    />

                    <button
                        onClick={nextImage}
                        className="absolute right-4 p-4 text-white/50 hover:text-white transition-colors hover:bg-white/10 rounded-full"
                    >
                        <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                    </button>

                    <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-white/80 font-medium">
                        {currentImageIndex + 1} / {images.length}
                    </div>
                </div>
            )}
        </div>
    );
}
