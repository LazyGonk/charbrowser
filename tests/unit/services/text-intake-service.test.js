import { describe, expect, it } from 'vitest';
import { parseIntakeText } from '../../../src/services/text-intake-service.js';

function field(result, key) {
    return result.proposals.find((proposal) => proposal.field === key);
}

describe('text-intake-service', () => {
    it('detects labelled fields and Markdown sections', () => {
        const result = parseIntakeText(`Name: Mara
Tags: fantasy, sailor, storm

## Description
A weathered sailor with a careful smile.

## First Message
The lantern swings as Mara looks up.`);

        expect(field(result, 'name')?.value).toBe('Mara');
        expect(field(result, 'name')?.confidence).toBe('high');
        expect(field(result, 'tags')?.value).toEqual(['fantasy', 'sailor', 'storm']);
        expect(field(result, 'description')?.value).toContain('weathered sailor');
        expect(field(result, 'firstMes')?.value).toContain('lantern swings');
        expect(result.leftover).toBe('');
    });

    it('detects bold labels with the colon inside the bold markers', () => {
        const result = parseIntakeText(`**Name:** Mara
**Description:** A sailor with a careful smile.
**First Message:** The lantern swings.`);

        expect(field(result, 'name')?.value).toBe('Mara');
        expect(field(result, 'description')?.value).toContain('careful smile');
        expect(field(result, 'firstMes')?.value).toContain('lantern swings');
    });

    it('detects flat and wrapped XML-like sections', () => {
        const result = parseIntakeText(`<character>
<name>Mara</name>
<description>A sailor with a careful smile.</description>
<first_mes>The lantern swings.</first_mes>
</character>`);

        expect(field(result, 'name')?.value).toBe('Mara');
        expect(field(result, 'name')?.confidence).toBe('high');
        expect(field(result, 'description')?.value).toContain('careful smile');
        expect(field(result, 'firstMes')?.value).toContain('lantern swings');
    });

    it('does not use generic XML wrappers as the character name', () => {
        const result = parseIntakeText(`<character>
<description>A sailor with a careful smile.</description>
<first_mes>The lantern swings.</first_mes>
</character>`);

        expect(field(result, 'name')).toBeUndefined();
        expect(field(result, 'description')?.value).toContain('careful smile');
        expect(field(result, 'firstMes')?.value).toContain('lantern swings');
    });

    it('still infers a name from a character-named wrapper', () => {
        const result = parseIntakeText(`<Mara>
<description>A sailor with a careful smile.</description>
</Mara>`);

        expect(field(result, 'name')?.value).toBe('Mara');
        expect(field(result, 'name')?.confidence).toBe('medium');
    });

    it('parses known XML sections that contain inline HTML', () => {
        const result = parseIntakeText(`<name>Mara</name>
<description><p>A <strong>sailor</strong>.</p><p>Second paragraph.</p></description>`);

        expect(field(result, 'description')?.value).toContain('<strong>sailor</strong>');
        expect(field(result, 'description')?.value).toContain('Second paragraph.');
        expect(result.leftover).toBe('');
    });

    it('parses known sections nested inside unknown wrappers', () => {
        const result = parseIntakeText(`<wrapper>
<character>
<description>A sailor with a careful smile.</description>
<first_mes>The lantern swings.</first_mes>
</character>
</wrapper>`);

        expect(field(result, 'name')).toBeUndefined();
        expect(field(result, 'description')?.value).toContain('careful smile');
        expect(field(result, 'firstMes')?.value).toContain('lantern swings');
        expect(result.leftover).toBe('');
    });

    it('uses an unknown top-level heading as a name and keeps its body as leftover', () => {
        const result = parseIntakeText(`# Mara

A wandering sailor.

## Personality
Quiet, watchful, and stubborn.`);

        expect(field(result, 'name')?.value).toBe('Mara');
        expect(field(result, 'name')?.confidence).toBe('medium');
        expect(field(result, 'personality')?.value).toContain('Quiet, watchful');
        expect(result.leftover).toContain('A wandering sailor.');
    });

    it('detects alternating dialogue as example messages', () => {
        const result = parseIntakeText(`{{user}}: Hello.
{{char}}: Welcome back.`);

        expect(field(result, 'mesExample')?.value).toContain('{{user}}: Hello.');
        expect(field(result, 'mesExample')?.value).toContain('{{char}}: Welcome back.');
    });

    it('keeps a multi-paragraph alternate greeting as one item', () => {
        const result = parseIntakeText(`## Alternate Greetings

First paragraph of the greeting.

Second paragraph of the greeting.`);

        expect(field(result, 'alternateGreetings')?.value).toEqual([
            'First paragraph of the greeting.\n\nSecond paragraph of the greeting.',
        ]);
    });

    it('splits bullet-list alternate greetings', () => {
        const result = parseIntakeText(`## Alternate Greetings
- First greeting.
- Second greeting.`);

        expect(field(result, 'alternateGreetings')?.value).toEqual([
            'First greeting.',
            'Second greeting.',
        ]);
    });

    it('returns a warning when nothing recognizable is found', () => {
        const result = parseIntakeText('Just a paragraph with no labelled fields.');

        expect(result.proposals).toHaveLength(0);
        expect(result.warnings.length).toBeGreaterThan(0);
        expect(result.leftover).toContain('Just a paragraph');
    });
});
