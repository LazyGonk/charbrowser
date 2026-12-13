/**
 * Text intake parsing for pasted character drafts.
 *
 * Architectural context: authors often have a character written as Markdown,
 * forum prose, or loose XML-like sections. This service turns that text into
 * reviewable field proposals for the card editor. It never writes to a card
 * directly; the UI decides which proposals to apply.
 */

/**
 * @typedef {'string'|'list'} IntakeFieldType
 */

/**
 * @typedef {Object} IntakeFieldDefinition
 * @property {string} label
 * @property {IntakeFieldType} type
 * @property {string[]} aliases
 */

/**
 * @typedef {Object} IntakeProposal
 * @property {string} id
 * @property {string} field
 * @property {string} label
 * @property {string} source
 * @property {'high'|'medium'} confidence
 * @property {string|string[]} value
 * @property {string} preview
 */

/**
 * @typedef {Object} IntakeResult
 * @property {IntakeProposal[]} proposals
 * @property {string} leftover
 * @property {string[]} warnings
 */

/** @type {Record<string, IntakeFieldDefinition>} */
export const INTAKE_FIELD_DEFINITIONS = {
    name: {
        label: 'Name',
        type: 'string',
        aliases: ['name', 'character name', 'char name', 'full name', 'title'],
    },
    description: {
        label: 'Description',
        type: 'string',
        aliases: ['description', 'appearance', 'physical description', 'looks', 'character description', 'profile', 'bio', 'biography', 'backstory'],
    },
    personality: {
        label: 'Personality',
        type: 'string',
        aliases: ['personality', 'traits', 'temperament', 'psychology', 'psychological profile', 'inner life'],
    },
    scenario: {
        label: 'Scenario',
        type: 'string',
        aliases: ['scenario', 'setting', 'context', 'situation', 'premise'],
    },
    firstMes: {
        label: 'First Message',
        type: 'string',
        aliases: ['first message', 'first mes', 'greeting', 'opening', 'intro', 'introduction', 'opening message'],
    },
    mesExample: {
        label: 'Example Messages',
        type: 'string',
        aliases: ['example messages', 'example dialogue', 'sample dialogue', 'mes example', 'dialogue', 'examples', 'example conversation'],
    },
    creatorNotes: {
        label: 'Creator Notes',
        type: 'string',
        aliases: ['creator notes', 'author notes', 'notes', 'usage notes', 'creator commentary'],
    },
    systemPrompt: {
        label: 'System Prompt',
        type: 'string',
        aliases: ['system prompt', 'main prompt', 'system instructions', 'instructions'],
    },
    postHistory: {
        label: 'Post-History Instructions',
        type: 'string',
        aliases: ['post history instructions', 'post history', 'jailbreak', 'post instruction', 'post instructions'],
    },
    tags: {
        label: 'Tags',
        type: 'list',
        aliases: ['tags', 'keywords', 'categories', 'labels'],
    },
    creator: {
        label: 'Creator',
        type: 'string',
        aliases: ['creator', 'author', 'created by', 'creator name'],
    },
    characterVersion: {
        label: 'Character Version',
        type: 'string',
        aliases: ['character version', 'version', 'card version'],
    },
    alternateGreetings: {
        label: 'Alternate Greetings',
        type: 'list',
        aliases: ['alternate greetings', 'alternate greeting', 'alt greetings', 'additional greetings', 'greetings'],
    },
    groupOnlyGreetings: {
        label: 'Group-Only Greetings',
        type: 'list',
        aliases: ['group only greetings', 'group greeting', 'group greetings', 'group chat greetings'],
    },
};

const FIELD_ORDER = Object.keys(INTAKE_FIELD_DEFINITIONS);
const ALIAS_LOOKUP = new Map();

for (const [field, definition] of Object.entries(INTAKE_FIELD_DEFINITIONS)) {
    for (const alias of definition.aliases) {
        ALIAS_LOOKUP.set(normalizeAlias(alias), field);
    }
}

/**
 * Normalizes a heading or key for alias lookup.
 * @param {string} value
 * @returns {string}
 */
function normalizeAlias(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[_\-.]+/g, ' ')
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * Normalizes card line endings and trims outer whitespace.
 * @param {unknown} value
 * @returns {string}
 */
function normalizeText(value) {
    return String(value ?? '').replace(/\r\n?/g, '\n').trim();
}

/**
 * Removes bold/italic markers from a heading.
 * @param {string} value
 * @returns {string}
 */
function cleanHeading(value) {
    return String(value || '').replace(/[*_`]+/g, '').replace(/:\s*$/, '').trim();
}

/**
 * Splits comma, semicolon, bullet, and newline separated values.
 * @param {string} value
 * @returns {string[]}
 */
export function parseIntakeList(value) {
    const text = String(value || '').trim();
    if (!text) {
        return [];
    }

    const lines = text
        .split('\n')
        .map((line) => line.replace(/^\s*(?:[-*+]\s+|\d+[.)]\s+)/, '').trim())
        .filter(Boolean);

    const source = lines.length > 1 ? lines : text.split(/[;,]/);
    return [...new Set(source.map((item) => item.trim()).filter(Boolean))];
}

/**
 * Normalizes list-like field input. Tags split on commas and bullets.
 * Greetings keep paragraphs intact unless the text is an explicit list or is
 * separated by horizontal rules.
 * @param {string} field
 * @param {string|string[]} value
 * @returns {string[]}
 */
function normalizeListValue(field, value) {
    if (Array.isArray(value)) {
        return value.map((item) => String(item || '').trim()).filter(Boolean);
    }

    const text = String(value || '').trim();
    if (!text) {
        return [];
    }

    if (field === 'tags') {
        return parseIntakeList(text);
    }

    const rules = text.split(/\n\s*---+\s*\n/).map((item) => item.trim()).filter(Boolean);
    if (rules.length > 1) {
        return rules;
    }

    const lines = text.split('\n');
    const bulletLines = lines.filter((line) => /^\s*(?:[-*+]|\d+[.)])\s+/.test(line));
    if (bulletLines.length >= 2) {
        return bulletLines.map((line) => line.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '').trim()).filter(Boolean);
    }

    return [text];
}

/**
 * Returns the field key for a heading/tag/key, or null.
 * @param {string} value
 * @returns {string | null}
 */
function resolveField(value) {
    return ALIAS_LOOKUP.get(normalizeAlias(value)) || null;
}

/**
 * Formats a proposal preview for the review sheet.
 * @param {string|string[]} value
 * @returns {string}
 */
function buildPreview(value) {
    if (Array.isArray(value)) {
        return value.join(' · ');
    }
    const text = String(value || '').replace(/\s+/g, ' ').trim();
    return text.length > 180 ? `${text.slice(0, 177)}...` : text;
}

/**
 * Creates a proposal collector that merges repeated fields.
 * @returns {{add: (field: string, value: string|string[], source: string, confidence: 'high'|'medium') => void, list: () => IntakeProposal[]}}
 */
function createCollector() {
    /** @type {Map<string, IntakeProposal>} */
    const proposals = new Map();

    function add(field, value, source, confidence) {
        const definition = INTAKE_FIELD_DEFINITIONS[field];
        if (!definition) {
            return;
        }

        if (definition.type === 'list') {
            const incoming = normalizeListValue(field, value);
            if (incoming.length === 0) {
                return;
            }

            const existing = proposals.get(field);
            const merged = [...new Set([...(existing?.value || []), ...incoming])];
            proposals.set(field, {
                id: field,
                field,
                label: definition.label,
                source: existing?.source || source,
                confidence: existing?.confidence === 'high' || confidence === 'high' ? 'high' : 'medium',
                value: merged,
                preview: buildPreview(merged),
            });
            return;
        }

        const text = String(value || '').trim();
        if (!text) {
            return;
        }

        const existing = proposals.get(field);
        if (existing) {
            if (field === 'name') {
                if (existing.confidence !== 'high' && confidence === 'high') {
                    proposals.set(field, {
                        ...existing,
                        source,
                        confidence,
                        value: text,
                        preview: buildPreview(text),
                    });
                }
                return;
            }
            if (String(existing.value).includes(text)) {
                return;
            }
            const merged = `${existing.value}\n\n${text}`.trim();
            proposals.set(field, {
                ...existing,
                confidence: existing.confidence === 'high' || confidence === 'high' ? 'high' : 'medium',
                value: merged,
                preview: buildPreview(merged),
            });
            return;
        }

        proposals.set(field, {
            id: field,
            field,
            label: definition.label,
            source,
            confidence,
            value: text,
            preview: buildPreview(text),
        });
    }

    function list() {
        return FIELD_ORDER
            .map((field) => proposals.get(field))
            .filter(Boolean);
    }

    return { add, list };
}

/**
 * Returns true for lines that start a key/value pair.
 * @param {string} line
 * @returns {boolean}
 */
function isKeyValueLine(line) {
    const plain = String(line || '').replace(/\*\*/g, '');
    return /^\s*(?:[-*+]\s+)?[\p{L}][\p{L}\p{N} /_-]{1,40}?\s*:\s*\S?/u.test(plain);
}

/**
 * Parses one key/value block from the top of a pasted draft.
 * @param {string} text
 * @param {ReturnType<typeof createCollector>} collector
 * @returns {string} Text that was not consumed as key/value pairs.
 */
function parseKeyValueBlocks(text, collector) {
    const lines = text.split('\n');
    const consumed = new Set();
    const leftovers = [];

    for (let index = 0; index < lines.length; index += 1) {
        const plainLine = lines[index].replace(/\*\*/g, '');
        const match = plainLine.match(/^\s*(?:[-*+]\s+)?([\p{L}][\p{L}\p{N} /_-]{1,40}?)\s*:\s*(.*)$/u);
        if (!match) {
            continue;
        }

        const field = resolveField(match[1]);
        if (!field) {
            continue;
        }

        let value = match[2].trim();
        consumed.add(index);

        if (!value) {
            const collected = [];
            let cursor = index + 1;
            while (cursor < lines.length && !isKeyValueLine(lines[cursor]) && !/^\s*#{1,6}\s+/.test(lines[cursor])) {
                collected.push(lines[cursor]);
                consumed.add(cursor);
                cursor += 1;
            }
            value = collected.join('\n').trim();
            index = cursor - 1;
        }

        collector.add(field, value, `Key "${cleanHeading(match[1])}"`, 'high');
    }

    for (let index = 0; index < lines.length; index += 1) {
        if (!consumed.has(index) && lines[index].trim()) {
            leftovers.push(lines[index]);
        }
    }

    return leftovers.join('\n').trim();
}

/**
 * Tag names that wrap a draft without identifying the character. These must
 * never become the inferred card name.
 * @type {Set<string>}
 */
const GENERIC_XML_WRAPPERS = new Set([
    'character', 'characters', 'char', 'chara', 'card', 'bot', 'persona',
    'profile', 'data', 'root', 'entry', 'entity', 'sheet', 'template',
    'output', 'response', 'wrapper',
]);

/**
 * Adds a name proposal from a non-generic XML wrapper tag.
 * @param {string} tag
 * @param {ReturnType<typeof createCollector>} collector
 */
function inferXmlWrapperName(tag, collector) {
    if (GENERIC_XML_WRAPPERS.has(normalizeAlias(tag))) {
        return;
    }

    const tagName = cleanHeading(tag);
    if (tagName && !resolveField(tagName)) {
        collector.add('name', tagName, 'XML wrapper', 'medium');
    }
}

/**
 * Removes nested whole-body XML wrappers so inner sections can be read.
 * @param {string} text
 * @param {ReturnType<typeof createCollector>} collector
 * @returns {string}
 */
function unwrapXmlWrappers(text, collector) {
    let body = text;

    while (true) {
        const wrapper = body.match(/^\s*<([\p{L}][\w.-]*)>([\s\S]*)<\/\1>\s*$/u);
        if (!wrapper || !wrapper[2].includes('<')) {
            break;
        }

        // A known field may legitimately contain inline markup; keep the whole
        // section so the field parser can capture it.
        if (resolveField(wrapper[1])) {
            break;
        }

        inferXmlWrapperName(wrapper[1], collector);
        body = wrapper[2];
    }

    return body;
}

/**
 * Parses flat XML-like sections. Nested wrappers are unwrapped first so inner
 * sections can be read individually. Known fields accept inline markup; unknown
 * sections that contain markup are searched recursively.
 * @param {string} text
 * @param {ReturnType<typeof createCollector>} collector
 * @returns {{remaining: string, leftover: string}}
 */
function parseXmlSections(text, collector) {
    const body = unwrapXmlWrappers(text, collector);
    const leftover = [];
    const sectionPattern = /<([\p{L}][\w.-]*)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gu;
    const remaining = body.replace(sectionPattern, (full, tag, content) => {
        const value = String(content).trim();
        if (!value) {
            return '';
        }

        const field = resolveField(tag);
        if (field) {
            collector.add(field, value, `XML <${tag}>`, 'high');
            return '';
        }

        if (String(content).includes('<')) {
            const nested = parseXmlSections(String(content), collector);
            if (nested.remaining) {
                leftover.push(nested.remaining);
            }
            if (nested.leftover) {
                leftover.push(nested.leftover);
            }
            return '';
        }

        leftover.push(value);
        return '';
    });

    return { remaining: remaining.trim(), leftover: leftover.join('\n\n').trim() };
}

/**
 * Extracts Markdown heading sections.
 * @param {string} text
 * @param {ReturnType<typeof createCollector>} collector
 * @returns {{remaining: string, leftover: string}}
 */
function parseHeadingSections(text, collector) {
    const headingMatches = [...text.matchAll(/^(#{1,6})\s+(.+)$/gm)];
    if (headingMatches.length === 0) {
        return { remaining: text, leftover: '' };
    }

    const leftovers = [];
    const before = text.slice(0, headingMatches[0].index).trim();

    for (let index = 0; index < headingMatches.length; index += 1) {
        const match = headingMatches[index];
        const title = cleanHeading(match[2]);
        const start = (match.index || 0) + match[0].length;
        const end = index + 1 < headingMatches.length
            ? headingMatches[index + 1].index
            : text.length;
        const body = text.slice(start, end).trim();
        const field = resolveField(title);

        if (field) {
            collector.add(field, body, `Heading "${title}"`, 'high');
            continue;
        }

        if (/^(?:alternate )?greeting\s*\d+$/i.test(title)) {
            collector.add('alternateGreetings', body, `Heading "${title}"`, 'high');
            continue;
        }

        if (!collector.list().some((proposal) => proposal.field === 'name')) {
            const candidate = title.replace(/\s+/g, ' ').trim();
            if (candidate.length > 0 && candidate.length <= 80) {
                collector.add('name', candidate, `Heading "${title}"`, 'medium');
                if (body) {
                    leftovers.push(body);
                }
                continue;
            }
        }

        if (body) {
            leftovers.push(body);
        }
    }

    return { remaining: before, leftover: leftovers.join('\n\n').trim() };
}

/**
 * Detects alternating {{user}} / {{char}} dialogue.
 * @param {string} text
 * @param {ReturnType<typeof createCollector>} collector
 */
function parseDialogue(text, collector) {
    if (!/\{\{\s*(?:user|char)\s*\}\}\s*:/i.test(text)) {
        return;
    }

    if (collector.list().some((proposal) => proposal.field === 'mesExample')) {
        return;
    }

    const lines = text.split('\n');
    const dialogueLines = lines.filter((line) => /^\s*(?:\{\{\s*(?:user|char)\s*\}\}|(?:user|char|you|character))\s*:/i.test(line));
    if (dialogueLines.length >= 2) {
        collector.add('mesExample', dialogueLines.join('\n').trim(), 'Dialogue pattern', 'medium');
    }
}

/**
 * Parses pasted text into reviewable card-field proposals.
 * @param {string} input
 * @returns {IntakeResult}
 */
export function parseIntakeText(input) {
    const text = normalizeText(input);
    const collector = createCollector();
    const warnings = [];

    if (!text) {
        return { proposals: [], leftover: '', warnings: ['Paste some text first.'] };
    }

    const xml = parseXmlSections(text, collector);
    const headings = parseHeadingSections(xml.remaining, collector);
    const keyValueLeftover = parseKeyValueBlocks(headings.remaining, collector);
    const leftover = [keyValueLeftover, headings.leftover, xml.leftover]
        .filter(Boolean)
        .join('\n\n')
        .trim();

    parseDialogue(text, collector);

    const proposals = collector.list();
    if (proposals.length === 0) {
        warnings.push('No recognizable card fields were found. Keep the text as notes or edit it and try again.');
    }

    return { proposals, leftover, warnings };
}

/**
 * Returns a short human label for a proposal target.
 * @param {string} field
 * @returns {string}
 */
export function getIntakeFieldLabel(field) {
    return INTAKE_FIELD_DEFINITIONS[field]?.label || field;
}
