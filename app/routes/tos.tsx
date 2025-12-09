import type { MetaFunction } from "react-router";

export const meta: MetaFunction = () => {
    return [
        { title: "Terms of Service | Sustainable Spaces" },
        { name: "description", content: "Terms of Service for Sustainable Spaces" },
    ];
}

export default function TermsOfService() {
    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <h1 className="text-3xl font-bold mb-6 text-gray-900">Terms of Service</h1>

            <div className="prose prose-emerald max-w-none">
                <p className="text-gray-600 mb-4">Last updated: {new Date().toLocaleDateString()}</p>

                <section className="mb-6">
                    <h2 className="text-xl font-semibold mb-3 text-gray-800">1. Introduction</h2>
                    <p className="text-gray-600">
                        Welcome to Sustainable Spaces. By accessing our website, you agree to these Terms of Service.
                        Please read them carefully.
                    </p>
                </section>

                <section className="mb-6">
                    <h2 className="text-xl font-semibold mb-3 text-gray-800">2. Crowdfunding & Sweepstakes</h2>
                    <p className="text-gray-600">
                        Participation in our crowdfunding initiatives and any associated sweepstakes is subject to
                        local laws and regulations. Specifically, certain features may be unavailable in Florida
                        or other jurisdictions where prohibited by law.
                    </p>
                </section>

                <section className="mb-6">
                    <h2 className="text-xl font-semibold mb-3 text-gray-800">3. User Responsibilities</h2>
                    <p className="text-gray-600">
                        Users are responsible for maintaining the confidentiality of their account information
                        and for all activities that occur under their account.
                    </p>
                </section>
            </div>
        </div>
    );
}
