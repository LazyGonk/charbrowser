import { describe, expect, it } from 'vitest';
import {
    isKnownLorebookMetaKey,
    parseCommaList,
    parseOptionalNumber,
    readLorebookField,
    writeLorebookField,
} from '../../../src/services/lorebook-service.js';

describe('lorebook-service field aliases', () => {
    it('reads canonical and camelCase aliases', () => {
        expect(readLorebookField({ secondary_keys: ['one'] }, 'secondaryKeys')).toEqual(['one']);
        expect(readLorebookField({ keysecondary: ['two'] }, 'secondaryKeys')).toEqual(['two']);
        expect(readLorebookField({ insertion_order: 12 }, 'order')).toBe(12);
        expect(readLorebookField({ order: 8 }, 'order')).toBe(8);
        expect(readLorebookField({ caseSensitive: true }, 'caseSensitive')).toBe(true);
    });

    it('reads advanced fields from a SillyTavern extensions object', () => {
        const meta = {
            extensions: {
                position: 2,
                depth: 6,
                probability: 35,
                useProbability: true,
                role: 2,
                sticky: 3,
                scan_depth: 9,
                case_sensitive: false,
                constant: true,
            },
        };

        expect(readLorebookField(meta, 'position')).toBe(2);
        expect(readLorebookField(meta, 'depth')).toBe(6);
        expect(readLorebookField(meta, 'probability')).toBe(35);
        expect(readLorebookField(meta, 'useProbability')).toBe(true);
        expect(readLorebookField(meta, 'role')).toBe(2);
        expect(readLorebookField(meta, 'sticky')).toBe(3);
        expect(readLorebookField(meta, 'scanDepth')).toBe(9);
        expect(readLorebookField(meta, 'caseSensitive')).toBe(false);
        expect(readLorebookField(meta, 'constant')).toBe(true);
    });

    it('prefers top-level values over extensions when both exist', () => {
        const meta = {
            position: 'before_char',
            extensions: { position: 2 },
        };

        expect(readLorebookField(meta, 'position')).toBe('before_char');
    });

    it('reads enabled from an inverse disable field', () => {
        expect(readLorebookField({ disable: true }, 'enabled')).toBe(false);
        expect(readLorebookField({ disable: false }, 'enabled')).toBe(true);
        expect(readLorebookField({ enabled: false }, 'enabled')).toBe(false);
    });

    it('writes the aliases a loaded card already uses', () => {
        const meta = { keysecondary: ['old'] };
        writeLorebookField(meta, 'secondaryKeys', ['new']);
        expect(meta.keysecondary).toEqual(['new']);
        expect(meta).not.toHaveProperty('secondary_keys');
    });

    it('writes the canonical field when no alias exists', () => {
        const meta = {};
        writeLorebookField(meta, 'order', 42);
        expect(meta.insertion_order).toBe(42);
        expect(meta).not.toHaveProperty('order');
    });

    it('updates inverse aliases consistently', () => {
        const meta = { disable: false };
        writeLorebookField(meta, 'enabled', false);
        expect(meta.disable).toBe(true);
        expect(meta).not.toHaveProperty('enabled');
    });

    it('updates advanced fields inside extensions without adding top-level duplicates', () => {
        const meta = {
            extensions: {
                position: 2,
                depth: 6,
                useProbability: true,
            },
        };

        writeLorebookField(meta, 'position', 4);
        writeLorebookField(meta, 'depth', 2);
        writeLorebookField(meta, 'useProbability', false);

        expect(meta.extensions).toEqual({
            position: 4,
            depth: 2,
            useProbability: false,
        });
        expect(meta).not.toHaveProperty('position');
        expect(meta).not.toHaveProperty('depth');
        expect(meta).not.toHaveProperty('use_probability');
    });

    it('updates both top-level and extension aliases when both exist', () => {
        const meta = {
            case_sensitive: true,
            extensions: { case_sensitive: true },
        };

        writeLorebookField(meta, 'caseSensitive', false);

        expect(meta.case_sensitive).toBe(false);
        expect(meta.extensions.case_sensitive).toBe(false);
    });

    it('keeps unknown metadata separate from known fields', () => {
        expect(isKnownLorebookMetaKey('constant')).toBe(true);
        expect(isKnownLorebookMetaKey('keysecondary')).toBe(true);
        expect(isKnownLorebookMetaKey('disable')).toBe(true);
        expect(isKnownLorebookMetaKey('extensions')).toBe(true);
        expect(isKnownLorebookMetaKey('custom_world_flag')).toBe(false);
    });
});

describe('lorebook-service value parsing', () => {
    it('parses comma lists and arrays', () => {
        expect(parseCommaList('one, two ,, three')).toEqual(['one', 'two', 'three']);
        expect(parseCommaList([' one ', 'two'])).toEqual(['one', 'two']);
    });

    it('distinguishes empty from invalid optional numbers', () => {
        expect(parseOptionalNumber('')).toBeNull();
        expect(parseOptionalNumber(null)).toBeNull();
        expect(parseOptionalNumber('12')).toBe(12);
        expect(parseOptionalNumber('nope')).toBeUndefined();
    });
});
