/**
 * Card payload merging for the character-card editor.
 *
 * Architectural context: the editor only exposes a subset of the V1/V2/V3
 * character-card schema. Rebuilding a card from those inputs drops advanced
 * fields, extensions, unknown keys, and character-book-level settings. This
 * module starts from the originally loaded payload and updates only the fields
 * owned by the form, so a save is lossless for everything the editor does not
 * understand.
 */

/**
 * @typedef {Object} CardFormLorebookEntry
 * @property {string} name
 * @property {string} keys
 * @property {string} content
 * @property {Record<string, any>} meta
 */

/**
 * @typedef {Object} CardForm
 * @property {string} schemaVersion
 * @property {string} name
 * @property {string} description
 * @property {string} firstMes
 * @property {string} creatorNotes
 * @property {string} scenario
 * @property {string[]} tags
 * @property {CardFormLorebookEntry[]} characterBook
 * @property {Object} [characterBookSettings]
 * @property {string} [characterBookSettings.name]
 * @property {string} [characterBookSettings.description]
 * @property {number | string | null} [characterBookSettings.scanDepth]
 * @property {number | string | null} [characterBookSettings.tokenBudget]
 * @property {boolean} [characterBookSettings.recursiveScanning]
 * @property {string} [personality]
 * @property {string} [mesExample]
 * @property {string} [systemPrompt]
 * @property {string} [postHistoryInstructions]
 * @property {string[]} [alternateGreetings]
 * @property {string} [creator]
 * @property {string} [characterVersion]
 * @property {string[]} [groupOnlyGreetings]
 * @property {number | string | null} [creationDate]
 * @property {number | string | null} [modificationDate]
 */

/**
 * Returns true for plain objects that can be treated as JSON records.
 * @param {unknown} value
 * @returns {boolean}
 */
function isRecord(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Clones a JSON-compatible value without retaining references from the loaded card.
 * @template T
 * @param {T} value
 * @returns {T}
 */
function cloneJson(value) {
    return JSON.parse(JSON.stringify(value));
}

/**
 * Returns the schema-bearing card object for v2/v3 wrappers or the root payload.
 * @param {any} payload
 * @returns {any}
 */
function unwrapPayload(payload) {
    return isRecord(payload) && isRecord(payload.data) ? payload.data : payload;
}

/**
 * Normalizes comma-separated or array keys into a trimmed comma-separated string.
 * @param {unknown} value
 * @returns {string}
 */
function normalizeKeys(value) {
    if (Array.isArray(value)) {
        return value.map((item) => String(item || '').trim()).filter(Boolean).join(', ');
    }

    return String(value || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
        .join(', ');
}

/**
 * Returns true when an object owns the given key.
 * @param {Record<string, any>} value
 * @param {string} key
 * @returns {boolean}
 */
function hasOwn(value, key) {
    return Object.prototype.hasOwnProperty.call(value, key);
}

/**
 * Uses a form string when present, otherwise keeps the loaded value.
 * @param {unknown} value
 * @param {string} fallback
 * @returns {string}
 */
function formString(value, fallback) {
    return typeof value === 'string' ? value : fallback;
}

/**
 * Uses a form string array when present, otherwise keeps the loaded value.
 * @param {unknown} value
 * @param {string[]} fallback
 * @returns {string[]}
 */
function formStringArray(value, fallback) {
    if (!Array.isArray(value)) {
        return fallback;
    }

    return value.map((item) => String(item ?? '').trim()).filter(Boolean);
}

/**
 * Applies an optional Unix timestamp. Undefined leaves the loaded value alone;
 * null or an empty string removes the property.
 * @param {Record<string, any>} data
 * @param {string} key
 * @param {unknown} value
 */
function applyTimestamp(data, key, value) {
    if (value === undefined) {
        return;
    }
    if (value === null || value === '') {
        delete data[key];
        return;
    }

    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
        data[key] = parsed;
    }
}

/**
 * Builds one character-book entry while preserving unknown entry metadata.
 * @param {CardFormLorebookEntry} entry
 * @param {number} index
 * @returns {Record<string, any>}
 */
function buildLorebookEntry(entry, index) {
    const meta = isRecord(entry?.meta) ? cloneJson(entry.meta) : {};
    const normalizedMeta = {};

    for (const [key, value] of Object.entries(meta)) {
        if (key === 'keys' || key === 'key' || key === 'content' || key === 'text') {
            continue;
        }
        normalizedMeta[key] = value;
    }

    const output = {
        ...normalizedMeta,
        id: Number.isFinite(Number(normalizedMeta.id)) ? Number(normalizedMeta.id) : index,
        keys: normalizeKeys(entry?.keys)
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean),
        content: String(entry?.content || '').trim(),
        comment: String(entry?.name || '').trim(),
    };

    if (hasOwn(normalizedMeta, 'name')
        || typeof output.name !== 'string'
        || output.name.trim().length === 0) {
        output.name = String(entry?.name || '').trim();
    }

    return output;
}

/**
 * Applies an optional numeric book setting. Undefined preserves the loaded
 * value; null or an empty string removes it, unless a new book should keep its
 * schema default.
 * @param {Record<string, any>} book
 * @param {string} key
 * @param {unknown} value
 * @param {boolean} keepDefaultWhenEmpty
 */
function applyBookNumber(book, key, value, keepDefaultWhenEmpty = false) {
    if (value === undefined) {
        return;
    }
    if (value === null || value === '') {
        if (!keepDefaultWhenEmpty) {
            delete book[key];
        }
        return;
    }

    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
        book[key] = parsed;
    }
}

/**
 * Returns true when form settings would create a character book on their own.
 * @param {any} settings
 * @returns {boolean}
 */
function hasCharacterBookSettings(settings) {
    if (!isRecord(settings)) {
        return false;
    }

    return Boolean(
        (typeof settings.name === 'string' && settings.name.trim())
        || (typeof settings.description === 'string' && settings.description.trim())
        || (settings.scanDepth !== null && settings.scanDepth !== undefined && settings.scanDepth !== '')
        || (settings.tokenBudget !== null && settings.tokenBudget !== undefined && settings.tokenBudget !== '')
        || settings.recursiveScanning === true
    );
}

/**
 * Builds a character book that preserves original book-level settings and
 * unknown book fields. Returns null only when neither the form nor the loaded
 * card had a character book.
 * @param {CardForm} form
 * @param {any} baseBook
 * @returns {Record<string, any> | null}
 */
function buildCharacterBook(form, baseBook) {
    const formEntries = Array.isArray(form.characterBook) ? form.characterBook : [];
    const hasBaseBook = baseBook !== null && baseBook !== undefined;
    const settings = isRecord(form.characterBookSettings) ? form.characterBookSettings : null;
    if (!hasBaseBook && formEntries.length === 0 && !hasCharacterBookSettings(settings)) {
        return null;
    }

    const baseBookRecord = isRecord(baseBook) ? cloneJson(baseBook) : {};
    const book = {
        name: '',
        description: '',
        scan_depth: 2,
        token_budget: 512,
        recursive_scanning: false,
        extensions: {},
        ...baseBookRecord,
    };

    if (settings) {
        if (typeof settings.name === 'string') {
            book.name = settings.name.trim();
        }
        if (typeof settings.description === 'string') {
            book.description = settings.description.trim();
        }
        applyBookNumber(book, 'scan_depth', settings.scanDepth, !hasBaseBook);
        applyBookNumber(book, 'token_budget', settings.tokenBudget, !hasBaseBook);
        if (typeof settings.recursiveScanning === 'boolean') {
            book.recursive_scanning = settings.recursiveScanning;
        }
    }

    book.entries = formEntries.map((entry, index) => buildLorebookEntry(entry, index));
    return book;
}

/**
 * Builds a V1 root payload while preserving fields the V1 form does not own.
 * @param {CardForm} form
 * @param {any} baseRoot
 * @param {string | null} baseSchemaVersion
 * @returns {Record<string, any>}
 */
function buildV1Payload(form, baseRoot, baseSchemaVersion) {
    const payload = isRecord(baseRoot) ? cloneJson(baseRoot) : {};

    payload.name = form.name;
    payload.description = form.description;
    payload.scenario = form.scenario;
    payload.first_mes = form.firstMes;

    // V1 has no creator_notes field. Older builds used Creator Notes as the
    // personality editor; keep that as a fallback when the newer field is absent.
    payload.personality = formString(
        form.personality,
        formString(payload.personality, typeof form.creatorNotes === 'string' ? form.creatorNotes : '')
    );
    payload.mes_example = formString(form.mesExample, formString(payload.mes_example, ''));

    return payload;
}

/**
 * Builds a V2/V3 payload from a loaded card, preserving advanced and unknown data.
 * @param {CardForm} form
 * @param {any} basePayload
 * @param {any} baseRoot
 * @returns {Record<string, any>}
 */
function buildV2V3Payload(form, basePayload, baseRoot) {
    const data = isRecord(baseRoot) ? cloneJson(baseRoot) : {};
    const defaults = {
        personality: '',
        mes_example: '',
        creator_notes: '',
        system_prompt: '',
        post_history_instructions: '',
        tags: [],
        creator: '',
        character_version: '',
        alternate_greetings: [],
        extensions: {},
    };

    for (const [key, value] of Object.entries(defaults)) {
        if (!hasOwn(data, key)) {
            data[key] = cloneJson(value);
        }
    }

    data.name = form.name;
    data.description = form.description;
    data.first_mes = form.firstMes;
    data.creator_notes = formString(form.creatorNotes, data.creator_notes ?? '');
    data.scenario = form.scenario;
    data.tags = Array.isArray(form.tags) ? [...form.tags] : (Array.isArray(data.tags) ? data.tags : []);
    data.personality = formString(form.personality, data.personality ?? '');
    data.mes_example = formString(form.mesExample, data.mes_example ?? '');
    data.system_prompt = formString(form.systemPrompt, data.system_prompt ?? '');
    data.post_history_instructions = formString(form.postHistoryInstructions, data.post_history_instructions ?? '');
    data.alternate_greetings = formStringArray(
        form.alternateGreetings,
        Array.isArray(data.alternate_greetings) ? data.alternate_greetings : []
    );
    data.creator = formString(form.creator, data.creator ?? '');
    data.character_version = formString(form.characterVersion, data.character_version ?? '');

    const characterBook = buildCharacterBook(form, data.character_book);
    if (characterBook) {
        data.character_book = characterBook;
    } else {
        delete data.character_book;
    }

    if (form.schemaVersion === '3.0') {
        data.group_only_greetings = formStringArray(
            form.groupOnlyGreetings,
            Array.isArray(data.group_only_greetings) ? data.group_only_greetings : []
        );
        applyTimestamp(data, 'creation_date', form.creationDate);
        applyTimestamp(data, 'modification_date', form.modificationDate);
    } else {
        // V2 has no group-only greetings or card timestamps. Remove known V3
        // fields so a downgraded card does not claim V3 data while using a V2
        // wrapper. Unknown/custom fields remain preserved.
        delete data.group_only_greetings;
        delete data.creation_date;
        delete data.modification_date;
    }

    const isV3 = form.schemaVersion === '3.0';
    const targetSpec = isV3 ? 'chara_card_v3' : 'chara_card_v2';
    const targetSpecVersion = isV3 ? '3.0' : '2.0';

    // Preserve top-level wrapper keys (including unknown ones) when the loaded
    // payload already had a v2/v3 wrapper.
    if (isRecord(basePayload) && hasOwn(basePayload, 'spec')) {
        return {
            ...cloneJson(basePayload),
            spec: targetSpec,
            spec_version: targetSpecVersion,
            data,
        };
    }

    return {
        spec: targetSpec,
        spec_version: targetSpecVersion,
        data,
    };
}

/**
 * Builds a schema-specific card payload without discarding fields the editor
 * does not own.
 * @param {CardForm} form
 * @param {any} basePayload Original parsed card payload, or null for a new card.
 * @param {string | null} baseSchemaVersion Detected schema of basePayload.
 * @returns {Record<string, any>}
 */
export function buildCardPayloadFromForm(form, basePayload = null, baseSchemaVersion = null) {
    const baseRoot = basePayload ? unwrapPayload(basePayload) : null;

    if (form.schemaVersion === '1.0') {
        return buildV1Payload(form, baseRoot, baseSchemaVersion);
    }

    return buildV2V3Payload(form, basePayload, baseRoot);
}
