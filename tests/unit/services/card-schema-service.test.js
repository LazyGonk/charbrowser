import { describe, expect, it } from 'vitest';
import { buildCardPayloadFromForm } from '../../../src/services/card-schema-service.js';

function makeForm(overrides = {}) {
    return {
        schemaVersion: '3.0',
        name: 'Edited Name',
        description: 'Edited description',
        firstMes: 'Edited greeting',
        creatorNotes: 'Edited notes',
        scenario: 'Edited scenario',
        tags: ['edited', 'tags'],
        characterBook: [],
        ...overrides,
    };
}

describe('card-schema-service buildCardPayloadFromForm', () => {
    it('returns the loaded card unchanged when no form-owned field was edited', () => {
        const base = {
            spec: 'chara_card_v3',
            spec_version: '3.0',
            extra_wrapper: 'keep',
            data: {
                name: 'Original',
                description: 'Original description',
                first_mes: 'Original greeting',
                creator_notes: 'Original notes',
                scenario: 'Original scenario',
                tags: ['one', 'two'],
                personality: 'Personality',
                mes_example: 'Example',
                system_prompt: 'System',
                post_history_instructions: 'Post',
                alternate_greetings: ['Alt one', 'Alt two'],
                group_only_greetings: ['Group'],
                creator: 'Author',
                character_version: '1.2',
                extensions: { keep: { deeply: true } },
                unknown_data: 'keep',
                character_book: {
                    name: 'Book',
                    description: 'Book description',
                    scan_depth: 4,
                    token_budget: 1024,
                    recursive_scanning: true,
                    extensions: { keep: true },
                    entries: [
                        {
                            id: 0,
                            keys: ['key'],
                            content: 'Lore content',
                            comment: 'Lore entry',
                            enabled: true,
                            insertion_order: 10,
                            extensions: { entry: true },
                            unknown_entry: 'keep',
                        },
                    ],
                },
            },
        };

        const form = makeForm({
            name: 'Original',
            description: 'Original description',
            firstMes: 'Original greeting',
            creatorNotes: 'Original notes',
            scenario: 'Original scenario',
            tags: ['one', 'two'],
            characterBook: [
                {
                    name: 'Lore entry',
                    keys: 'key',
                    content: 'Lore content',
                    meta: {
                        id: 0,
                        enabled: true,
                        insertion_order: 10,
                        extensions: { entry: true },
                        unknown_entry: 'keep',
                    },
                },
            ],
        });

        const result = buildCardPayloadFromForm(form, base, '3.0');

        expect(result.extra_wrapper).toBe('keep');
        expect(result.data).toMatchObject({
            personality: 'Personality',
            mes_example: 'Example',
            system_prompt: 'System',
            post_history_instructions: 'Post',
            alternate_greetings: ['Alt one', 'Alt two'],
            group_only_greetings: ['Group'],
            creator: 'Author',
            character_version: '1.2',
            extensions: { keep: { deeply: true } },
            unknown_data: 'keep',
        });
        expect(result.data.character_book).toMatchObject({
            name: 'Book',
            description: 'Book description',
            scan_depth: 4,
            token_budget: 1024,
            recursive_scanning: true,
            extensions: { keep: true },
            entries: [
                {
                    id: 0,
                    keys: ['key'],
                    content: 'Lore content',
                    comment: 'Lore entry',
                    enabled: true,
                    insertion_order: 10,
                    extensions: { entry: true },
                    unknown_entry: 'keep',
                },
            ],
        });
    });

    it('preserves advanced fields, extensions, unknown keys, and wrapper keys', () => {
        const base = {
            spec: 'chara_card_v3',
            spec_version: '3.0',
            unknown_wrapper: { keep: true },
            data: {
                name: 'Original',
                description: 'Original description',
                first_mes: 'Original greeting',
                creator_notes: 'Original notes',
                scenario: 'Original scenario',
                tags: ['original'],
                personality: 'Warm but guarded',
                mes_example: '<START>\n{{user}}: Hi\n{{char}}: Hello',
                system_prompt: 'Stay in character',
                post_history_instructions: 'Never narrate {{user}}',
                alternate_greetings: ['Greeting two', 'Greeting three'],
                group_only_greetings: ['Group greeting'],
                creator: 'Card Author',
                character_version: '2.1',
                extensions: { depth_prompt: { depth: 4 } },
                unknown_data: { keep: true },
            },
        };

        const result = buildCardPayloadFromForm(makeForm(), base, '3.0');

        expect(result.spec).toBe('chara_card_v3');
        expect(result.unknown_wrapper).toEqual({ keep: true });
        expect(result.data.name).toBe('Edited Name');
        expect(result.data.description).toBe('Edited description');
        expect(result.data.first_mes).toBe('Edited greeting');
        expect(result.data.personality).toBe('Warm but guarded');
        expect(result.data.mes_example).toBe('<START>\n{{user}}: Hi\n{{char}}: Hello');
        expect(result.data.system_prompt).toBe('Stay in character');
        expect(result.data.post_history_instructions).toBe('Never narrate {{user}}');
        expect(result.data.alternate_greetings).toEqual(['Greeting two', 'Greeting three']);
        expect(result.data.group_only_greetings).toEqual(['Group greeting']);
        expect(result.data.creator).toBe('Card Author');
        expect(result.data.character_version).toBe('2.1');
        expect(result.data.extensions).toEqual({ depth_prompt: { depth: 4 } });
        expect(result.data.unknown_data).toEqual({ keep: true });
        expect(result.data.tags).toEqual(['edited', 'tags']);
    });

    it('preserves character-book-level settings and unknown entry fields', () => {
        const base = {
            spec: 'chara_card_v3',
            spec_version: '3.0',
            data: {
                name: 'Original',
                description: 'Description',
                first_mes: 'Hello',
                creator_notes: '',
                scenario: '',
                tags: [],
                character_book: {
                    name: 'My Lore',
                    description: 'Book notes',
                    scan_depth: 7,
                    token_budget: 2048,
                    recursive_scanning: true,
                    extensions: { custom: true },
                    unknown_book_field: 'keep me',
                    entries: [
                        {
                            id: 42,
                            keys: ['sword'],
                            content: 'A sword.',
                            comment: 'Sword',
                            enabled: true,
                            insertion_order: 12,
                            extensions: { custom_entry: true },
                        },
                    ],
                },
            },
        };

        const form = makeForm({
            characterBook: [
                {
                    name: 'Sword',
                    keys: 'sword, blade',
                    content: 'An edited sword.',
                    meta: {
                        id: 42,
                        enabled: true,
                        insertion_order: 12,
                        extensions: { custom_entry: true },
                    },
                },
            ],
        });

        const result = buildCardPayloadFromForm(form, base, '3.0');
        const book = result.data.character_book;

        expect(book.name).toBe('My Lore');
        expect(book.description).toBe('Book notes');
        expect(book.scan_depth).toBe(7);
        expect(book.token_budget).toBe(2048);
        expect(book.recursive_scanning).toBe(true);
        expect(book.extensions).toEqual({ custom: true });
        expect(book.unknown_book_field).toBe('keep me');
        expect(book.entries).toHaveLength(1);
        expect(book.entries[0]).toMatchObject({
            id: 42,
            keys: ['sword', 'blade'],
            content: 'An edited sword.',
            comment: 'Sword',
            enabled: true,
            insertion_order: 12,
            extensions: { custom_entry: true },
        });
    });

    it('preserves fields the V1 editor does not display', () => {
        const base = {
            name: 'Original',
            description: 'Original description',
            personality: 'Original personality',
            scenario: 'Original scenario',
            first_mes: 'Original greeting',
            mes_example: '<START>\nExample',
            unknown_v1_field: 'keep me',
        };

        const result = buildCardPayloadFromForm(makeForm({ schemaVersion: '1.0' }), base, '1.0');

        expect(result.name).toBe('Edited Name');
        expect(result.description).toBe('Edited description');
        expect(result.personality).toBe('Original personality');
        expect(result.mes_example).toBe('<START>\nExample');
        expect(result.unknown_v1_field).toBe('keep me');
    });

    it('writes V1 personality and example messages from their dedicated fields', () => {
        const base = {
            name: 'Original',
            description: 'Description',
            personality: 'Original personality',
            scenario: 'Scenario',
            first_mes: 'Hello',
            mes_example: 'Original example',
        };

        const form = makeForm({
            schemaVersion: '1.0',
            personality: 'New personality',
            mesExample: 'New example',
        });

        const result = buildCardPayloadFromForm(form, base, '1.0');

        expect(result.personality).toBe('New personality');
        expect(result.mes_example).toBe('New example');
    });

    it('writes all advanced V2/V3 fields from the form', () => {
        const base = {
            spec: 'chara_card_v3',
            spec_version: '3.0',
            data: {
                name: 'Original',
                description: 'Description',
                first_mes: 'Hello',
                creator_notes: '',
                scenario: '',
                tags: [],
                personality: 'Old personality',
                mes_example: 'Old example',
                system_prompt: 'Old system',
                post_history_instructions: 'Old post',
                alternate_greetings: ['Old alternate'],
                creator: 'Old creator',
                character_version: '0.1',
                group_only_greetings: ['Old group'],
                creation_date: 100,
                modification_date: 200,
            },
        };

        const form = makeForm({
            personality: 'New personality',
            mesExample: 'New example',
            systemPrompt: 'New system',
            postHistoryInstructions: 'New post',
            alternateGreetings: ['New alternate one', 'New alternate two'],
            creator: 'New creator',
            characterVersion: '2.0',
            groupOnlyGreetings: ['New group'],
            creationDate: 1700000000,
            modificationDate: 1700000100,
        });

        const result = buildCardPayloadFromForm(form, base, '3.0');

        expect(result.data.personality).toBe('New personality');
        expect(result.data.mes_example).toBe('New example');
        expect(result.data.system_prompt).toBe('New system');
        expect(result.data.post_history_instructions).toBe('New post');
        expect(result.data.alternate_greetings).toEqual(['New alternate one', 'New alternate two']);
        expect(result.data.creator).toBe('New creator');
        expect(result.data.character_version).toBe('2.0');
        expect(result.data.group_only_greetings).toEqual(['New group']);
        expect(result.data.creation_date).toBe(1700000000);
        expect(result.data.modification_date).toBe(1700000100);
    });

    it('clears optional V3 fields when the form is emptied', () => {
        const base = {
            spec: 'chara_card_v3',
            spec_version: '3.0',
            data: {
                name: 'Original',
                description: 'Description',
                first_mes: 'Hello',
                creator_notes: '',
                scenario: '',
                tags: [],
                group_only_greetings: ['Old group'],
                creation_date: 100,
                modification_date: 200,
            },
        };

        const form = makeForm({
            groupOnlyGreetings: [],
            creationDate: null,
            modificationDate: null,
        });

        const result = buildCardPayloadFromForm(form, base, '3.0');

        expect(result.data.group_only_greetings).toEqual([]);
        expect(result.data).not.toHaveProperty('creation_date');
        expect(result.data).not.toHaveProperty('modification_date');
    });

    it('drops known V3-only fields when saving as V2', () => {
        const base = {
            spec: 'chara_card_v3',
            spec_version: '3.0',
            data: {
                name: 'Original',
                description: 'Description',
                first_mes: 'Hello',
                creator_notes: '',
                scenario: '',
                tags: [],
                group_only_greetings: ['Old group'],
                creation_date: 100,
                modification_date: 200,
                extensions: { keep: true },
            },
        };

        const result = buildCardPayloadFromForm(makeForm({ schemaVersion: '2.0' }), base, '3.0');

        expect(result.spec).toBe('chara_card_v2');
        expect(result.data).not.toHaveProperty('group_only_greetings');
        expect(result.data).not.toHaveProperty('creation_date');
        expect(result.data).not.toHaveProperty('modification_date');
        expect(result.data.extensions).toEqual({ keep: true });
    });

    it('keeps V2 advanced fields when saving a V2 card', () => {
        const base = {
            spec: 'chara_card_v2',
            spec_version: '2.0',
            data: {
                name: 'Original',
                description: 'Description',
                first_mes: 'Hello',
                creator_notes: '',
                scenario: '',
                tags: [],
                personality: 'Personality',
                mes_example: 'Example',
                system_prompt: 'System',
                post_history_instructions: 'Post',
                alternate_greetings: ['Alt'],
                extensions: { keep: true },
            },
        };

        const result = buildCardPayloadFromForm(makeForm({ schemaVersion: '2.0' }), base, '2.0');

        expect(result.spec).toBe('chara_card_v2');
        expect(result.spec_version).toBe('2.0');
        expect(result.data.personality).toBe('Personality');
        expect(result.data.mes_example).toBe('Example');
        expect(result.data.system_prompt).toBe('System');
        expect(result.data.post_history_instructions).toBe('Post');
        expect(result.data.alternate_greetings).toEqual(['Alt']);
        expect(result.data.extensions).toEqual({ keep: true });
    });

    it('builds a complete new card when there is no loaded payload', () => {
        const result = buildCardPayloadFromForm(makeForm({ characterBook: [] }), null, null);

        expect(result.spec).toBe('chara_card_v3');
        expect(result.spec_version).toBe('3.0');
        expect(result.data).toMatchObject({
            name: 'Edited Name',
            description: 'Edited description',
            first_mes: 'Edited greeting',
            creator_notes: 'Edited notes',
            scenario: 'Edited scenario',
            tags: ['edited', 'tags'],
            personality: '',
            mes_example: '',
            system_prompt: '',
            post_history_instructions: '',
            alternate_greetings: [],
            group_only_greetings: [],
            extensions: {},
        });
        expect(result.data.character_book).toBeUndefined();
    });

    it('upgrades a V1 root to a V2 wrapper without losing personality or example messages', () => {
        const base = {
            name: 'Original',
            description: 'Description',
            personality: 'Personality',
            scenario: 'Scenario',
            first_mes: 'Hello',
            mes_example: 'Example',
        };

        const result = buildCardPayloadFromForm(makeForm({ schemaVersion: '2.0' }), base, '1.0');

        expect(result.spec).toBe('chara_card_v2');
        expect(result.data.personality).toBe('Personality');
        expect(result.data.mes_example).toBe('Example');
        expect(result.data.name).toBe('Edited Name');
    });

    it('updates character-book settings without dropping unknown book fields', () => {
        const base = {
            spec: 'chara_card_v3',
            spec_version: '3.0',
            data: {
                name: 'Original',
                description: 'Description',
                first_mes: 'Hello',
                creator_notes: '',
                scenario: '',
                tags: [],
                character_book: {
                    name: 'Old book',
                    description: 'Old description',
                    scan_depth: 2,
                    token_budget: 512,
                    recursive_scanning: false,
                    extensions: { keep: true },
                    unknown_book_field: 'keep me',
                    entries: [],
                },
            },
        };

        const form = makeForm({
            characterBookSettings: {
                name: 'New book',
                description: 'New description',
                scanDepth: 7,
                tokenBudget: 2048,
                recursiveScanning: true,
            },
        });

        const result = buildCardPayloadFromForm(form, base, '3.0');

        expect(result.data.character_book).toMatchObject({
            name: 'New book',
            description: 'New description',
            scan_depth: 7,
            token_budget: 2048,
            recursive_scanning: true,
            extensions: { keep: true },
            unknown_book_field: 'keep me',
        });
    });

    it('keeps default book numbers for a new book with entries', () => {
        const form = makeForm({
            characterBook: [
                {
                    name: 'Entry',
                    keys: 'key',
                    content: 'Content',
                    meta: { id: 0 },
                },
            ],
            characterBookSettings: {
                name: '',
                description: '',
                scanDepth: null,
                tokenBudget: null,
                recursiveScanning: false,
            },
        });

        const result = buildCardPayloadFromForm(form, null, null);

        expect(result.data.character_book.scan_depth).toBe(2);
        expect(result.data.character_book.token_budget).toBe(512);
        expect(result.data.character_book.recursive_scanning).toBe(false);
    });

    it('creates a book from settings alone when the user fills one in', () => {
        const form = makeForm({
            characterBook: [],
            characterBookSettings: {
                name: 'Standalone lore',
                description: '',
                scanDepth: null,
                tokenBudget: null,
                recursiveScanning: false,
            },
        });

        const result = buildCardPayloadFromForm(form, null, null);

        expect(result.data.character_book).toMatchObject({
            name: 'Standalone lore',
            entries: [],
        });
    });
});
