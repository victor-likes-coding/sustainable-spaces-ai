import { Link, Outlet, useLoaderData, useLocation, Form } from "react-router";
import { useEffect, useState, useRef } from "react";
import { requireUser } from "~/services/auth.server";
import type { Route } from "./+types/dashboard";

export async function loader({ request }: Route.LoaderArgs) {
    const user = await requireUser(request);
    return { user };
}

export default function DashboardLayout() {
    const { user } = useLoaderData<typeof loader>();
    const location = useLocation();
    const [showWelcome, setShowWelcome] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    const profileMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const hasSeenWelcome = sessionStorage.getItem("hasSeenWelcome");
        if (!hasSeenWelcome) {
            setShowWelcome(true);
            sessionStorage.setItem("hasSeenWelcome", "true");
            const timer = setTimeout(() => setShowWelcome(false), 3000);
            return () => clearTimeout(timer);
        }
    }, []);

    // Close profile menu on click outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
                setIsProfileMenuOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const navigationGroups = [
        {
            title: "Overview",
            items: [
                { name: 'Dashboard', href: '/dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
                { name: 'Find a Home', href: '/dashboard/search', icon: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' },
            ]
        },
        {
            title: "Management",
            items: [
                { name: 'Properties', href: '/dashboard/property', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4' },
                { name: 'My Tenants', href: '/dashboard/tenants', icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' },
            ]
        },
        {
            title: "Financials",
            items: [
                { name: 'Payments', href: '#', icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
                { name: 'Invoices', href: '#', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
            ]
        },
        {
            title: "System",
            items: [
                { name: 'Inbox', href: '/dashboard/inbox', icon: 'M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4' },
                // Admin/Staff Links
                ...((user.role === 'ADMIN' || user.role === 'STAFF') ? [
                    { name: 'Audit Logs', href: '/dashboard/audit', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
                    { name: 'Verification Queue', href: '/dashboard/verifications', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' }
                ] : []),
                ...((user.role === 'ADMIN') ? [
                    { name: 'User Management', href: '/dashboard/admin', icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' }
                ] : []),
                { name: 'Analytics', href: '#', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z' },
                { name: 'Security', href: '#', icon: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z' },
                { name: 'Help', href: '#', icon: 'M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a4.978 4.978 0 01-1.414-2.83m-1.414 5.658a9 9 0 01-2.167-9.238m7.824 2.167a1 1 0 111.414 1.414m-1.414-1.414L3 3m8.293 8.293l1.414 1.414' },
            ]
        }
    ];

    return (
        <div className="min-h-screen bg-dark-bg text-gray-100 transition-colors duration-200">
            {showWelcome && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-emerald-600 animate-fadeOut pointer-events-none">
                    <div className="text-center animate-bounceIn">
                        <h1 className="text-5xl font-extrabold text-white tracking-tight">
                            Welcome, {user.name || user.email.split('@')[0]}
                        </h1>
                        <p className="mt-4 text-emerald-100 text-xl">Accessing your dashboard...</p>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes fadeOut { 0% { opacity: 1; } 70% { opacity: 1; } 100% { opacity: 0; } }
                .animate-fadeOut { animation: fadeOut 3s ease-in-out forwards; }
                @keyframes bounceIn { 0% { transform: scale(0.9); opacity: 0; } 50% { transform: scale(1.05); opacity: 1; } 100% { transform: scale(1); opacity: 1; } }
                .animate-bounceIn { animation: bounceIn 1s ease-out forwards; }
            `}</style>

            <div className="flex h-screen overflow-hidden">
                {/* Sidebar */}
                <div className={`hidden md:flex md:flex-shrink-0 transition-all duration-300 ${isCollapsed ? 'w-20' : 'w-64'}`}>
                    <div className="flex flex-col w-full">
                        <div className="flex flex-col h-0 flex-1 bg-white dark:bg-slate-800 border-r border-gray-200 dark:border-slate-700">
                            {/* Header / Collapse Toggle */}
                            <div className={`flex items-center flex-shrink-0 h-16 px-4 bg-white dark:bg-slate-800 border-b border-gray-100 dark:border-slate-700 ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
                                {!isCollapsed && <span className="text-xl font-bold text-emerald-600 dark:text-emerald-500 truncate">Sustainable Spaces</span>}
                                <button
                                    onClick={() => setIsCollapsed(!isCollapsed)}
                                    className="p-1 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 dark:hover:bg-slate-700 focus:outline-none"
                                >
                                    <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={isCollapsed ? "M13 5l7 7-7 7M5 5l7 7-7 7" : "M11 19l-7-7 7-7m8 14l-7-7 7-7"} />
                                    </svg>
                                </button>
                            </div>

                            {/* Nav Items */}
                            <div className="flex-1 flex flex-col pt-5 pb-4 overflow-y-auto overflow-x-hidden">
                                <nav className="flex-1 px-2 space-y-6">
                                    {navigationGroups.map((group) => (
                                        <div key={group.title}>
                                            {!isCollapsed && <h3 className="px-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">{group.title}</h3>}
                                            <div className="space-y-1">
                                                {group.items.map((item) => (
                                                    <Link
                                                        key={item.name}
                                                        to={item.href}
                                                        className={`${location.pathname === item.href
                                                            ? 'bg-emerald-50 dark:bg-slate-700 text-emerald-600 dark:text-emerald-400'
                                                            : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700 hover:text-gray-900 dark:hover:text-white'
                                                            } group flex items-center px-2 py-2 text-sm font-medium rounded-md ${isCollapsed ? 'justify-center' : ''}`}
                                                        title={isCollapsed ? item.name : undefined}
                                                    >
                                                        <svg
                                                            className={`${location.pathname === item.href ? 'text-emerald-600 dark:text-emerald-400' : 'text-gray-400 dark:text-gray-400 group-hover:text-gray-500 dark:group-hover:text-gray-300'
                                                                } flex-shrink-0 h-6 w-6 ${!isCollapsed ? 'mr-3' : ''}`}
                                                            xmlns="http://www.w3.org/2000/svg"
                                                            fill="none"
                                                            viewBox="0 0 24 24"
                                                            stroke="currentColor"
                                                            aria-hidden="true"
                                                        >
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={item.icon} />
                                                        </svg>
                                                        {!isCollapsed && item.name}
                                                    </Link>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </nav>
                            </div>

                            {/* User Profile / Logout */}
                            <div className="flex-shrink-0 border-t border-gray-200 dark:border-slate-700 p-4 relative" ref={profileMenuRef}>
                                <button
                                    onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                                    className={`flex items-center w-full focus:outline-none group ${isCollapsed ? 'justify-center' : ''}`}
                                >
                                    <div className="h-9 w-9 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold border border-emerald-200">
                                        {user.name ? user.name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
                                    </div>
                                    {!isCollapsed && (
                                        <div className="ml-3 text-left">
                                            <p className="text-sm font-medium text-gray-700 dark:text-gray-200 group-hover:text-gray-900 dark:group-hover:text-white truncate w-32">
                                                {user.name || user.email}
                                            </p>
                                            <p className="text-xs font-medium text-gray-500 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-300">
                                                View Profile
                                            </p>
                                        </div>
                                    )}
                                </button>

                                {/* Popup Menu */}
                                {isProfileMenuOpen && (
                                    <div className="absolute bottom-full left-0 w-full mb-2 bg-white dark:bg-slate-700 rounded-md shadow-lg py-1 ring-1 ring-black ring-opacity-5 z-10 border border-gray-200 dark:border-slate-600">
                                        <div className="px-4 py-2 border-b border-gray-100 dark:border-slate-600">
                                            <p className="text-sm text-gray-900 dark:text-white font-medium truncate">{user.email}</p>
                                        </div>
                                        <Link
                                            to={`/dashboard/user/${user.id}`}
                                            className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-600"
                                            onClick={() => setIsProfileMenuOpen(false)}
                                        >
                                            Your Profile
                                        </Link>
                                        <Link
                                            to={`/dashboard/user/${user.id}/edit`}
                                            className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-600"
                                            onClick={() => setIsProfileMenuOpen(false)}
                                        >
                                            Settings
                                        </Link>
                                        <Form action="/logout" method="post">
                                            <button
                                                type="submit"
                                                className="block w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-slate-600"
                                            >
                                                Sign out
                                            </button>
                                        </Form>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <div className="flex flex-col w-0 flex-1 overflow-hidden">
                    <main className="flex-1 relative z-0 overflow-y-auto focus:outline-none">
                        <div className="py-6">
                            {/* Mobile header could go here if needed */}
                            <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
                                <h1 className="text-2xl font-semibold text-gray-900 dark:text-slate-100">
                                    {location.pathname === '/dashboard' ? 'Dashboard' :
                                        location.pathname.includes('/property') ? 'Properties' :
                                            location.pathname.includes('/inbox') ? 'Inbox' :
                                                location.pathname.includes('/user') ? 'Profile' :
                                                    location.pathname.includes('/crowdfund') ? 'Crowdfund' :
                                                        ''}
                                </h1>
                            </div>
                            <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
                                <div className="py-4">
                                    <Outlet />
                                </div>
                            </div>
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
}
