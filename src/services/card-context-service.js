/**
 * Builds the model-facing view of a character card.
 *
 * Architectural context: Model View is the single place in CharBrowser where
 * token cost is surfaced. This module assembles the card fields a chat client
 * normally sends, plus the lorebook entries that are always active, so the
 * editor can show one context estimate without pretending to be a tokenizer.
 */

import { readLorebookField } from './lorebook-service.js';
import { estimateTokens } from './token-estimator.js';

/**
 * @typedef {Object} CardContextSection
 * @property {string} key
 * @property {string} label
 * @property {string} text
 * @property {number} tokens
 */

/**
 * @typedef {Object} CardContextLorebookEntry
 * @property {string} name
 * @property {string} keys
 * @property {string} content
 * @property {number} tokens
 * @property {boolean} enabled
 * @property {boolean} constant
 */

/**
 * Card fields that normally reach the model.
 * @type {Array<{key: string, label: string, read: (form: any) => string}>}
 */
const CARD_CONTEXT_FIELDS = [
    { key: 'name', label: 'Name', read: (form) => form.name },
    { key: 'description', label: 'Description', read: (form) => form.description },
    { key: 'personality', label: 'Personality', read: (form) => form.personality },
    { key: 'scenario', label: 'Scenario', read: (form) => form.scenario },
    { key: 'mes_example', label: 'Example Messages', read: (form) => form.mesExample },
    { key: 'first_mes', label: 'First Message', read: (form) => form.firstMes },
    { key: 'system_prompt', label: 'System Prompt', read: (form) => form.systemPrompt },
    { key: 'post_history_instructions', label: 'Post-History Instructions', read: (form) => form.postHistoryInstructions },
];

/**
 * Builds per-section token counts and lorebook cost estimates.
 * @param {any} form
 * @returns {{
 *   sections: CardContextSection[],
 *   entries: CardContextLorebookEntry[],
 *   tags: string[],
 *   cardTokens: number,
 *   lorebookTokens: number,
 *   alwaysActiveTokens: number,
 *   contextTokens: number,
 *   hasLorebook: boolean,
 *   entryCount: number,
 *   constantCount: number,
 * }}
 */
export function buildCardContext(form) {
    const sections = CARD_CONTEXT_FIELDS.map((field) => {
        const text = String(field.read(form) ?? '').trim();
        return {
            key: field.key,
            label: field.label,
            text,
            tokens: estimateTokens(text),
        };
    });

    const cardTokens = sections.reduce((total, section) => total + section.tokens, 0);
    const entries = (Array.isArray(form?.characterBook) ? form.characterBook : []).map((entry, index) => {
        const meta = entry?.meta && typeof entry.meta === 'object' ? entry.meta : {};
        const content = String(entry?.content ?? '').trim();
        const enabled = readLorebookField(meta, 'enabled') !== false;
        return {
            name: String(entry?.name || `Entry ${index + 1}`),
            keys: String(entry?.keys || ''),
            content,
            tokens: estimateTokens(content),
            enabled,
            constant: readLorebookField(meta, 'constant') === true,
        };
    });

    const enabledEntries = entries.filter((entry) => entry.enabled);
    const alwaysActiveEntries = enabledEntries.filter((entry) => entry.constant);
    const lorebookTokens = enabledEntries.reduce((total, entry) => total + entry.tokens, 0);
    const alwaysActiveTokens = alwaysActiveEntries.reduce((total, entry) => total + entry.tokens, 0);

    return {
        sections,
        entries,
        tags: Array.isArray(form?.tags) ? [...form.tags] : [],
        cardTokens,
        lorebookTokens,
        alwaysActiveTokens,
        contextTokens: cardTokens + alwaysActiveTokens,
        hasLorebook: entries.length > 0,
        entryCount: entries.length,
        constantCount: alwaysActiveEntries.length,
    };
}
