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

    let existingRentRequest = null;
    if (user && property) {
        existingRentRequest = await prisma.rentRequest.findFirst({
            where: {
                propertyId: property.id,
                renterId: user.id
            }
        });
    }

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
                garage: 2, // Converted to number as per schema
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
            return { property: mockProperty, user, existingRentRequest: null };
        }
    }

    if (!property) {
        throw new Response("Not Found", { status: 404 });
    }

    return { property, user, existingRentRequest };
}

export async function action({ request, params }: Route.ActionArgs) {
    const user = await getUser(request);
    if (!user) throw redirect("/login");

    const formData = await request.formData();
    const intent = formData.get("intent");

    if (intent === "delete") {
        const property = await prisma.property.findUnique({ where: { id: params.id } });
        if (!property) throw new Response("Not Found", { status: 404 });
        if (property.ownerId !== user.id) throw new Response("Unauthorized", { status: 401 });

        if (property.status === 'RENTING') {
            // Ideally we pass this error back to the UI, but for now throwing Response or just not doing it is safer.
            // We can return null with an error in real app, but let's throw 400 for safety against direct requests.
            throw new Response("Cannot remove listing while it is currently rented.", { status: 400 });
        }

        await prisma.property.update({
            where: { id: params.id },
            data: { status: "INACTIVE" }
        });
        // Removed hard delete
        return redirect("/dashboard/property");
    }

    if (intent === "request-rent") {
        // Upsert Rent Request (Create or Update)
        const propertyId = params.id;
        const offerAmount = parseFloat(formData.get("offerAmount") as string);
        const message = formData.get("message") as string;

        const existing = await prisma.rentRequest.findFirst({
            where: {
                propertyId: propertyId!,
                renterId: user.id
            }
        });

        if (existing) {
            await prisma.rentRequest.update({
                where: { id: existing.id },
                data: {
                    offerAmount: offerAmount,
                    message: message,
                    // Optionally reset status or keep it? 
                    // If it was rejected, maybe reset to pending? 
                    // For now, let's reset to PENDING if we are editing.
                    status: "PENDING"
                }
            });
        } else {
            await prisma.rentRequest.create({
                data: {
                    propertyId: propertyId!,
                    renterId: user.id,
                    status: "PENDING",
                    offerAmount: offerAmount,
                    message: message
                }
            });
        }

        // Use a flash message or just redirect to inbox
        return redirect("/dashboard/inbox");
    }

    return null;
}

export default function PropertyDetail() {
    const { property, user, existingRentRequest } = useLoaderData<typeof loader>();
    const isOwner = user?.id === property.ownerId;
    const images = property.images ? JSON.parse(property.images) : [];

    const [applyModalOpen, setApplyModalOpen] = useState(false);
    // Pre-fill if exists, else default to rentAmount
    const [offerAmount, setOfferAmount] = useState(existingRentRequest ? existingRentRequest.offerAmount : property.rentAmount);

    // Also might want to pre-fill message if we had it, but schema might not have it or it's not in the loader details fully typed yet. 
    // Wait, prisma.rentRequest includes message.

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
                        {property.availableFrom && new Date(property.availableFrom) > new Date() && (
                            <span className="ml-3 inline-flex items-center px-3 py-0.5 rounded-full text-sm font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                                Available on {new Date(property.availableFrom).toLocaleDateString()}
                            </span>
                        )}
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
                            <input type="hidden" name="intent" value="delete" />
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

                            <button
                                onClick={() => setApplyModalOpen(true)}
                                className="w-full flex items-center justify-center px-8 py-4 border border-transparent rounded-lg shadow-sm text-lg font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-colors"
                            >
                                {existingRentRequest ? "Edit Application" : "Apply Now"}
                            </button>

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

            {/* Application Modal */}
            {applyModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    {/* Backdrop */}
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity" onClick={() => setApplyModalOpen(false)}></div>

                    {/* Modal Panel */}
                    <div className="relative bg-white dark:bg-slate-800 rounded-xl shadow-2xl max-w-lg w-full overflow-hidden animate-fade-in-up z-10 mx-auto">
                        <Form method="post">
                            <input type="hidden" name="intent" value="request-rent" />
                            <div className="px-6 py-6 border-b border-gray-100 dark:border-slate-700">
                                <div className="flex items-center space-x-4">
                                    <div className="flex-shrink-0 h-10 w-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                                        <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                                            Apply for Residence
                                        </h3>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">{property.address}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="px-6 py-6 space-y-6">
                                <div>
                                    <label htmlFor="offerAmount" className="block text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">
                                        Proposed Monthly Rent
                                    </label>
                                    <div className="relative rounded-md shadow-sm">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <span className="text-gray-500 sm:text-sm">$</span>
                                        </div>
                                        <input
                                            type="number"
                                            name="offerAmount"
                                            id="offerAmount"
                                            value={offerAmount}
                                            onChange={(e) => setOfferAmount(parseFloat(e.target.value))}
                                            className="focus:ring-emerald-500 focus:border-emerald-500 block w-full pl-7 pr-12 sm:text-lg border-gray-300 dark:border-slate-600 rounded-md py-3 dark:bg-slate-700 dark:text-white font-semibold"
                                            required
                                        />
                                        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                            <span className="text-gray-500 sm:text-sm">USD/mo</span>
                                        </div>
                                    </div>
                                    {offerAmount < property.rentAmount && (
                                        <div className="mt-3 flex items-start p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-md border border-yellow-200 dark:border-yellow-800/50">
                                            <svg className="h-5 w-5 text-yellow-500 mt-0.5 mr-2" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                                            <p className="text-sm text-yellow-700 dark:text-yellow-200 font-medium">
                                                Your offer is ${formatCurrency(property.rentAmount - offerAmount)} below asking price.
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label htmlFor="message" className="block text-sm font-bold text-gray-700 dark:text-gray-200 mb-2">
                                        Note to Homeowner
                                    </label>
                                    <textarea
                                        name="message"
                                        id="message"
                                        rows={4}
                                        defaultValue={existingRentRequest?.message || ""}
                                        className="shadow-sm focus:ring-emerald-500 focus:border-emerald-500 block w-full sm:text-sm border border-gray-300 dark:border-slate-600 rounded-md p-3 dark:bg-slate-700 dark:text-white"
                                        placeholder="Introduce yourself, share your move-in date, and explain why you're a great fit..."
                                    ></textarea>
                                </div>
                            </div>

                            <div className="bg-gray-50 dark:bg-slate-700/30 px-6 py-4 flex flex-row-reverse gap-3">
                                <button
                                    type="submit"
                                    className="w-full sm:w-auto inline-flex justify-center rounded-lg border border-transparent shadow-sm px-6 py-3 bg-emerald-600 text-base font-bold text-white hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-all"
                                >
                                    {existingRentRequest ? "Update Application" : "Send Application"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setApplyModalOpen(false)}
                                    className="w-full sm:w-auto inline-flex justify-center rounded-lg border border-gray-300 dark:border-slate-600 shadow-sm px-6 py-3 bg-white dark:bg-slate-800 text-base font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-all"
                                >
                                    Cancel
                                </button>
                            </div>
                        </Form>
                    </div>
                </div>
            )}
        </div>
    );
}
