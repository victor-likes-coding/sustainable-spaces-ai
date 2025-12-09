import { Link } from "react-router";

export default function About() {
    return (
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 bg-white dark:bg-dark-bg">
            <div className="text-center">
                <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 dark:text-slate-100 sm:text-5xl md:text-6xl">
                    About Sustainable Spaces
                </h1>
                <p className="mx-auto mt-6 max-w-2xl text-xl text-gray-500 dark:text-slate-300">
                    Reimagining housing for a sustainable future. Crowdfunding homes to stabilize rent and empower communities.
                </p>
            </div>

            <div className="mt-20">
                <div className="grid grid-cols-1 gap-12 lg:grid-cols-3 lg:gap-8">
                    <div className="space-y-4">
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Our Mission</h3>
                        <p className="text-lg text-gray-500 dark:text-slate-400">
                            To provide affordable, stable housing options for renters while giving homeowners efficient tools to manage their properties.
                        </p>
                    </div>
                    <div className="space-y-4">
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Crowdfunded Housing</h3>
                        <p className="text-lg text-gray-500 dark:text-slate-400">
                            By pooling resources, we purchase homes and offer rent stabilization. Contributors get a chance at free rent through our unique lottery system.
                        </p>
                    </div>
                    <div className="space-y-4">
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-slate-100">For Homeowners</h3>
                        <p className="text-lg text-gray-500 dark:text-slate-400">
                            A comprehensive platform to manage listings, background checks, payments, and maintenance requests.
                        </p>
                    </div>
                </div>
            </div>
            <div className="mt-10 text-center">
                <Link to="/" className="text-emerald-600 font-semibold hover:text-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300">Go back home</Link>
            </div>
        </div>
    );
}
