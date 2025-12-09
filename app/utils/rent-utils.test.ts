import { describe, it, expect } from "vitest";
import { calculateFairRent } from "./rent-utils";

describe("calculateFairRent", () => {
    it("should calculate fair rent correctly", () => {
        const piti = 1000;
        const result = calculateFairRent(piti);

        // 1000 * 1.28 = 1280 (Essential Fees)
        expect(result.basePiti).toBe(1000);
        expect(result.withEssentialFees).toBe(1280);

        // Breakdown
        // Capex: 1280 * 0.10 = 128
        expect(result.breakdown.capex).toBe(128);
        // Management: 1280 * 0.05 = 64
        expect(result.breakdown.management).toBe(64);
        // Vacancy: 1280 * 0.05 = 64
        expect(result.breakdown.vacancy).toBe(64);

        // Participation: 1280 - 1000 - 128 - 64 - 64 = 24
        expect(result.breakdown.participation).toBeCloseTo(24);

        // Flat Profit: 1280 * 0.15 = 192
        expect(result.flatProfit).toBe(192);

        // Total Rent: 1280 * 1.15 = 1472
        expect(result.totalRent).toBe(1472);
    });

    it("should handle zero PITI", () => {
        const result = calculateFairRent(0);
        expect(result.totalRent).toBe(0);
    });
});
