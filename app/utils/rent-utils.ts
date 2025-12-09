export function calculateFairRent(piti: number) {
    // PITI + Essential Fees (28%)
    const withEssentialFees = piti * 1.28;

    // Breakdown
    const capex = withEssentialFees * 0.10; // 10%
    const management = withEssentialFees * 0.05; // 5%
    const vacancy = withEssentialFees * 0.05; // 5%
    // The rest of the 28% increase goes to "Other Fees" (approx 8% or calculated remainder)
    const participation = withEssentialFees - piti - capex - management - vacancy;

    // Total with Flat Rate Profit (15%)
    const totalRent = withEssentialFees * 1.15;
    const flatProfit = withEssentialFees * 0.15;

    return {
        basePiti: piti,
        withEssentialFees,
        breakdown: {
            capex,
            management,
            vacancy,
            participation, // "Other Fees"
        },
        flatProfit,
        totalRent: Math.round(totalRent * 100) / 100 // Round to 2 decimals
    };
}
