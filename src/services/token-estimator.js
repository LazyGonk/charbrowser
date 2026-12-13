/**
 * Lightweight token estimation.
 *
 * Architectural context: CharBrowser does not bundle a model-specific
 * tokenizer. Model View needs a stable, clearly approximate number so authors
 * can compare card sections and lorebook cost. The estimate uses the larger of
 * a characters-per-token heuristic and a words-based heuristic.
 */

/**
 * Estimates tokens for a text value.
 * @param {unknown} value
 * @returns {number}
 */
export function estimateTokens(value) {
    const text = String(value ?? '');
    if (!text.trim()) {
        return 0;
    }

    const characters = text.length;
    const words = (text.match(/\S+/g) || []).length;
    return Math.max(Math.ceil(characters / 4), Math.ceil(words * 1.25));
}

/**
 * Formats a token count compactly for badges.
 * @param {number} count
 * @returns {string}
 */
export function formatTokenCount(count) {
    const value = Number.isFinite(count) ? Math.max(0, Math.round(count)) : 0;
    if (value >= 1000) {
        return `~${(value / 1000).toFixed(1)}k tok`;
    }
    return `~${value} tok`;
}

/**
 * Formats an exact token count for tooltips and detail rows.
 * @param {number} count
 * @returns {string}
 */
export function formatExactTokenCount(count) {
    const value = Number.isFinite(count) ? Math.max(0, Math.round(count)) : 0;
    return `${value.toLocaleString('en-US')} token${value === 1 ? '' : 's'}`;
}
