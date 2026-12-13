import { describe, expect, it } from 'vitest';
import { buildCardContext } from '../../../src/services/card-context-service.js';

function makeForm(overrides = {}) {
    return {
        name: 'Test Character',
        description: 'A detailed description of the character.',
        personality: 'Warm but guarded.',
        scenario: 'A quiet tavern at night.',
        mesExample: '{{user}}: Hello\n{{char}}: Welcome.',
        firstMes: 'The door creaks open.',
        systemPrompt: 'Stay in character.',
        postHistoryInstructions: 'Never narrate {{user}}.',
        tags: ['fantasy', 'tavern'],
        characterBook: [],
        ...overrides,
    };
}

describe('card-context-service', () => {
    it('builds section counts and card totals', () => {
        const context = buildCardContext(makeForm());

        expect(context.sections.map((section) => section.label)).toEqual([
            'Name',
            'Description',
            'Personality',
            'Scenario',
            'Example Messages',
            'First Message',
            'System Prompt',
            'Post-History Instructions',
        ]);
        expect(context.cardTokens).toBeGreaterThan(0);
        expect(context.contextTokens).toBe(context.cardTokens);
        expect(context.tags).toEqual(['fantasy', 'tavern']);
        expect(context.hasLorebook).toBe(false);
    });

    it('counts enabled lorebook entries and only always-active entries in the context total', () => {
        const context = buildCardContext(makeForm({
            characterBook: [
                {
                    name: 'Constant lore',
                    keys: 'always',
                    content: 'This is always inserted into the context.',
                    meta: { constant: true, enabled: true },
                },
                {
                    name: 'Keyword lore',
                    keys: 'keyword',
                    content: 'This only appears when the keyword matches.',
                    meta: { constant: false, enabled: true },
                },
                {
                    name: 'Disabled lore',
                    keys: 'disabled',
                    content: 'This entry is disabled and should not count.',
                    meta: { constant: true, disable: true },
                },
            ],
        }));

        expect(context.entryCount).toBe(3);
        expect(context.constantCount).toBe(1);
        expect(context.hasLorebook).toBe(true);
        expect(context.lorebookTokens).toBeGreaterThan(0);
        expect(context.alwaysActiveTokens).toBeGreaterThan(0);
        expect(context.alwaysActiveTokens).toBeLessThan(context.lorebookTokens);
        expect(context.contextTokens).toBe(context.cardTokens + context.alwaysActiveTokens);
        expect(context.entries[2].enabled).toBe(false);
        expect(context.entries[2].tokens).toBeGreaterThan(0);
    });

    it('returns zero totals for an empty card', () => {
        const context = buildCardContext({
            name: '',
            description: '',
            personality: '',
            scenario: '',
            mesExample: '',
            firstMes: '',
            systemPrompt: '',
            postHistoryInstructions: '',
            tags: [],
            characterBook: [],
        });

        expect(context.cardTokens).toBe(0);
        expect(context.contextTokens).toBe(0);
        expect(context.entryCount).toBe(0);
    });
});
