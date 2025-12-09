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

    return {
        activePropertiesCount,
        totalPropertiesCount,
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
