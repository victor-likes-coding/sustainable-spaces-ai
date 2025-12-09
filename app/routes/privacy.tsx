import type { MetaFunction } from "react-router";

export const meta: MetaFunction = () => {
    return [
        { title: "Privacy Policy | Sustainable Spaces" },
        { name: "description", content: "Privacy Policy for Sustainable Spaces" },
    ];
}

export default function Privacy() {
    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <h1 className="text-3xl font-bold mb-6 text-gray-900">Privacy Policy</h1>

            <div className="prose prose-emerald max-w-none">
                <p className="text-gray-600 mb-4">Last updated: {new Date().toLocaleDateString()}</p>

                <section className="mb-6">
                    <h2 className="text-xl font-semibold mb-3 text-gray-800">1. Information We Collect</h2>
                    <p className="text-gray-600">
                        We collect information you provide directly to us, such as when you create an account,
                        make a contribution, or communicate with us.
                    </p>
                </section>

                <section className="mb-6">
                    <h2 className="text-xl font-semibold mb-3 text-gray-800">2. How We Use Your Information</h2>
                    <p className="text-gray-600">
                        We use the information we collect to operate, maintain, and improve our services,
                        process transactions, and communicate with you.
                    </p>
                </section>

                <section className="mb-6">
                    <h2 className="text-xl font-semibold mb-3 text-gray-800">3. Data Security</h2>
                    <p className="text-gray-600">
                        We take reasonable measures to help protect information about you from loss, theft,
                        misuse and unauthorized access, disclosure, alteration and destruction.
                    </p>
                </section>
            </div>
        </div>
    );
}
