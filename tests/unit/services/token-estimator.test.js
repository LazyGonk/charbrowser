import { describe, expect, it } from 'vitest';
import { estimateTokens, formatExactTokenCount, formatTokenCount } from '../../../src/services/token-estimator.js';

describe('token-estimator', () => {
    it('returns zero for empty text', () => {
        expect(estimateTokens('')).toBe(0);
        expect(estimateTokens('   ')).toBe(0);
        expect(estimateTokens(null)).toBe(0);
    });

    it('increases with longer text', () => {
        const short = estimateTokens('hello world');
        const long = estimateTokens('hello world '.repeat(100));
        expect(short).toBeGreaterThan(0);
        expect(long).toBeGreaterThan(short);
    });

    it('formats compact and exact counts', () => {
        expect(formatTokenCount(42)).toBe('~42 tok');
        expect(formatTokenCount(1234)).toBe('~1.2k tok');
        expect(formatExactTokenCount(1)).toBe('1 token');
        expect(formatExactTokenCount(1200)).toBe('1,200 tokens');
    });
});
