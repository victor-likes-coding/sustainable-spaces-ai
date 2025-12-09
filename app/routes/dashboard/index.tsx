import { useLoaderData } from "react-router";
import { useState } from "react";
import { prisma } from "~/services/db.server";
import { requireUser } from "~/services/auth.server";
import type { Route } from "./+types/index";

export async function loader({ request }: Route.LoaderArgs) {
    const user = await requireUser(request);

    // 1. Vacancies: Count properties that are "ACTIVE" (assuming active means listed/vacant for MVP)
    const activePropertiesCount = await prisma.property.count({
        where: {
            ownerId: user.id,
            status: "ACTIVE"
        }
    });

    const totalPropertiesCount = await prisma.property.count({
        where: {
            ownerId: user.id
        }
    });

    // Check for active rental (as a renter)
    const activeRentRequest = await prisma.rentRequest.findFirst({
        where: {
            renterId: user.id,
            status: "APPROVED"
        },
        include: {
            property: {
                include: {
                    owner: true
                }
            }
        }
    });

    return {
        activePropertiesCount,
        totalPropertiesCount,
        activeRentRequest,
        // Mock data for other widgets
        rentCollected: 12450.00,
        rentGrowth: 15.8,
        onTimePayments: 86.5,
        paymentGrowth: 2.4,
        expenses: 3257.51,
        expenseGrowth: -4.3,
        // Mock monthly data for chart
        history: [
            { month: 'Jun', amount: 9800 },
            { month: 'Jul', amount: 10200 },
            { month: 'Aug', amount: 11000 },
            { month: 'Sep', amount: 10800 },
            { month: 'Oct', amount: 11500 },
            { month: 'Nov', amount: 12450 },
        ]
    };
}

// Simple SVG Circle Chart Component
function CircleChart({ percentage, colorClass, text }: { percentage: number, colorClass: string, text?: string }) {
    const radius = 16;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;

    return (
        <div className="relative h-16 w-16 flex items-center justify-center">
            <svg className="h-full w-full transform -rotate-90" viewBox="0 0 36 36">
                {/* Background Circle */}
                <path
                    className="text-gray-200 dark:text-slate-700"
                    strokeWidth="3"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                {/* Progress Circle */}
                <path
                    className={colorClass}
                    strokeDasharray={`${circumference} ${circumference}`}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    strokeWidth="3"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
            </svg>
            {text && (
                <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-gray-700 dark:text-gray-300">
                    {text}
                </div>
            )}
        </div>
    );
}

export default function DashboardIndex() {
    const data = useLoaderData<typeof loader>();
    const [expandedWidget, setExpandedWidget] = useState<string | null>('rent');

    const stats = [
        {
            id: 'rent',
            name: 'Rent Collected',
            value: `$${data.rentCollected.toLocaleString()}`,
            change: `+${data.rentGrowth}%`,
            changeType: 'positive',
            icon: '💰',
            expandable: true,
            // Custom render for the icon area if needed, otherwise uses icon
        },
        {
            id: 'payments',
            name: 'On-time Payments',
            value: `${data.onTimePayments}%`,
            change: `+${data.paymentGrowth}%`,
            changeType: 'positive',
            isChart: true,
            chartPercentage: data.onTimePayments,
            chartColor: 'text-emerald-500'
        },
        {
            id: 'vacancies',
            name: 'Active Listings',
            value: `${data.activePropertiesCount} / ${data.totalPropertiesCount}`,
            change: 'Properties listed',
            changeType: 'neutral',
            isChart: true,
            chartPercentage: data.totalPropertiesCount > 0 ? (data.activePropertiesCount / data.totalPropertiesCount) * 100 : 0,
            chartText: `${data.activePropertiesCount}/${data.totalPropertiesCount}`,
            chartColor: 'text-blue-500'
        },
        {
            id: 'expenses',
            name: 'Expenses',
            value: `$${data.expenses.toLocaleString()}`,
            change: `${data.expenseGrowth}%`,
            changeType: 'negative',
            icon: '📉'
        },
    ];

    return (
        <div>
            {/* Renter Dashboard Section */}
            {data.activeRentRequest && (
                <div className="mb-10 animate-fade-in-up">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                        <span className="mr-2">🏠</span> Current Home
                    </h2>
                    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-emerald-100 dark:border-emerald-900/30 overflow-hidden">
                        <div className="md:flex">
                            {/* Property Image & Basic Info */}
                            <div className="md:w-1/3 bg-gray-50 dark:bg-slate-900/50 relative">
                                {data.activeRentRequest.property.images ? (
                                    <img
                                        src={JSON.parse(data.activeRentRequest.property.images)[0]}
                                        alt="Property"
                                        className="w-full h-48 md:h-full object-cover"
                                    />
                                ) : (
                                    <div className="w-full h-48 md:h-full bg-gray-200 dark:bg-slate-700 flex items-center justify-center">
                                        <span className="text-gray-400">No Image</span>
                                    </div>
                                )}
                                <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/80 to-transparent p-4">
                                    <p className="text-white font-bold text-lg">{data.activeRentRequest.property.address}</p>
                                    <p className="text-gray-300 text-sm">{data.activeRentRequest.property.city}, {data.activeRentRequest.property.state}</p>
                                </div>
                            </div>

                            {/* Rent Status & Actions */}
                            <div className="p-6 md:w-2/3 flex flex-col justify-between">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                                    <div className="bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-lg border border-emerald-100 dark:border-emerald-800/50">
                                        <p className="text-sm text-emerald-800 dark:text-emerald-300 font-medium uppercase tracking-wide">Next Payment Due</p>
                                        <p className="text-2xl font-bold text-emerald-900 dark:text-emerald-100 mt-1">May 1, 2024</p>
                                        <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">Autopay is <span className="font-bold">ON</span></p>
                                    </div>
                                    <div className="bg-gray-50 dark:bg-slate-700/50 p-4 rounded-lg border border-gray-100 dark:border-slate-600">
                                        <p className="text-sm text-gray-500 dark:text-gray-400 font-medium uppercase tracking-wide">Amount Due</p>
                                        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                                            ${(data.activeRentRequest.offerAmount ?? data.activeRentRequest.property.rentAmount).toLocaleString()}
                                        </p>
                                        <div className="mt-2">
                                            <button className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium py-2 px-4 rounded shadow-sm transition-colors">
                                                Pay Now
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="border-t border-gray-100 dark:border-slate-700 pt-4 flex flex-wrap gap-3">
                                    <a
                                        href={`mailto:${data.activeRentRequest.property.owner.email}?subject=Regarding ${data.activeRentRequest.property.address}`}
                                        className="flex items-center text-sm text-gray-600 dark:text-gray-300 hover:text-emerald-600 dark:hover:text-emerald-400 font-medium transition-colors bg-white dark:bg-slate-700 px-3 py-2 rounded border border-gray-200 dark:border-slate-600 hover:border-emerald-300"
                                    >
                                        <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                                        Contact Homeowner
                                    </a>
                                    <button className="flex items-center text-sm text-gray-600 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 font-medium transition-colors bg-white dark:bg-slate-700 px-3 py-2 rounded border border-gray-200 dark:border-slate-600 hover:border-red-300">
                                        <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                                        Report Issue
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Stats Grid */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {stats.map((item) => (
                    <div
                        key={item.id}
                        className={`bg-white dark:bg-slate-800 overflow-hidden shadow-lg border border-gray-100 dark:border-slate-700 rounded-xl transition-all duration-200 ${item.expandable ? 'cursor-pointer hover:shadow-xl hover:border-emerald-200 dark:hover:border-emerald-900 group' : ''}`}
                        onClick={() => item.expandable && setExpandedWidget(expandedWidget === item.id ? null : item.id)}
                    >
                        <div className="p-5">
                            <div className="flex items-center">
                                <div className="flex-shrink-0">
                                    {item.isChart ? (
                                        <CircleChart
                                            percentage={item.chartPercentage!}
                                            colorClass={item.chartColor!}
                                            text={item.chartText} // Optional text in center
                                        />
                                    ) : (
                                        <div className="text-3xl p-3 bg-gray-50 dark:bg-slate-900 rounded-lg">
                                            {item.icon}
                                        </div>
                                    )}
                                </div>
                                <div className="ml-5 w-0 flex-1">
                                    <dl>
                                        <dt className="text-sm font-medium text-gray-500 dark:text-slate-400 truncate">
                                            {item.name}
                                        </dt>
                                        <dd>
                                            <div className="text-xl font-bold text-gray-900 dark:text-white mt-1">
                                                {item.value}
                                            </div>
                                        </dd>
                                    </dl>
                                </div>
                                {/* Removed Chevron for Expandable items per user request */}
                            </div>
                        </div>
                        <div className="bg-gray-50 dark:bg-slate-900 px-5 py-3 border-t border-gray-100 dark:border-slate-700">
                            <div className="text-sm">
                                <span className={`font-bold ${item.changeType === 'positive' ? 'text-green-600' : item.changeType === 'negative' ? 'text-red-500' : 'text-gray-500'}`}>
                                    {item.change}
                                </span>
                                <span className="text-gray-500 dark:text-slate-400 ml-1">from last month</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Expanded Content Area (Rent History) */}
            {expandedWidget === 'rent' && (
                <div className="mt-6 bg-white dark:bg-slate-800 shadow-xl border border-gray-200 dark:border-slate-700 rounded-2xl p-6 animate-fadeIn">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-white">Rent History (Last 6 Months)</h3>
                        <button
                            onClick={() => setExpandedWidget(null)}
                            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                    </div>

                    {/* CSS Bar Chart */}
                    <div className="h-64 flex items-end justify-between gap-4 px-4">
                        {data.history.map((point) => {
                            // Calculate height percentage relative to max
                            const height = Math.max((point.amount / 15000) * 100, 5);
                            return (
                                <div key={point.month} className="flex flex-col items-center flex-1 group">
                                    <div className="relative w-full max-w-[60px]">
                                        {/* Tooltip */}
                                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                                            ${point.amount.toLocaleString()}
                                        </div>
                                        {/* Bar */}
                                        <div
                                            className="w-full bg-emerald-200 dark:bg-emerald-900 rounded-t-lg hover:bg-emerald-400 dark:hover:bg-emerald-600 transition-all duration-300 relative overflow-hidden"
                                            style={{ height: `${height}%` }}
                                        >
                                            <div className="absolute bottom-0 left-0 w-full h-[15%] bg-emerald-300/30 dark:bg-emerald-500/30"></div>
                                        </div>
                                    </div>
                                    <span className="mt-3 text-sm font-medium text-gray-600 dark:text-slate-400">{point.month}</span>
                                </div>
                            );
                        })}
                    </div>
                    <div className="mt-4 text-center text-sm text-gray-500 dark:text-slate-500">
                        Total collected this period: <span className="font-semibold text-gray-900 dark:text-slate-300">${data.history.reduce((a, b) => a + b.amount, 0).toLocaleString()}</span>
                    </div>
                </div>
            )}


            {/* Placeholder for future Charts area */}
            <div className="mt-8 bg-white dark:bg-slate-800 shadow rounded-lg p-6">
                <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-slate-100 mb-4">Financial Overview</h3>
                <div className="h-64 border-2 border-dashed border-gray-200 dark:border-slate-700 rounded-lg flex items-center justify-center text-gray-500 dark:text-slate-400">
                    Chart Placeholder (Revenue vs Expenses)
                </div>
            </div>
        </div>
    );
}
