/**
 * Character-book field model.
 *
 * Architectural context: character cards store book entries in the V2/V3
 * character_book shape, while SillyTavern exports often add camelCase aliases.
 * This module defines the editable field set and reads/writes whichever alias
 * a loaded card already uses, so editing one representation never leaves a
 * stale duplicate behind.
 */

/**
 * @typedef {Object} LorebookFieldOption
 * @property {string} value
 * @property {string} label
 */

/**
 * @typedef {Object} LorebookFieldDefinition
 * @property {string} canonical
 * @property {string[]} aliases
 * @property {string[]} [inverseAliases]
 * @property {'boolean'|'tristate'|'number'|'array'|'string'|'object'|'select'|'position'} type
 * @property {string} label
 * @property {string} [hint]
 * @property {any} [defaultValue]
 * @property {LorebookFieldOption[]} [options]
 * @property {boolean} [allowEmpty]
 */

/**
 * Editable entry fields and the aliases used by card/SillyTavern exports.
 * @type {Record<string, LorebookFieldDefinition>}
 */
export const LOREBOOK_FIELD_DEFS = {
    enabled: {
        canonical: 'enabled',
        aliases: ['enabled'],
        inverseAliases: ['disable'],
        type: 'boolean',
        defaultValue: true,
        label: 'Enabled',
        hint: 'Disabled entries are kept in the card but never activate.',
    },
    constant: {
        canonical: 'constant',
        aliases: ['constant'],
        type: 'boolean',
        defaultValue: false,
        label: 'Constant',
        hint: 'Always active, without keyword matching.',
    },
    vectorized: {
        canonical: 'vectorized',
        aliases: ['vectorized'],
        type: 'boolean',
        defaultValue: false,
        label: 'Vectorized',
    },
    selective: {
        canonical: 'selective',
        aliases: ['selective'],
        type: 'boolean',
        defaultValue: false,
        label: 'Selective',
    },
    selectiveLogic: {
        canonical: 'selectiveLogic',
        aliases: ['selectiveLogic', 'selective_logic'],
        type: 'select',
        defaultValue: 0,
        label: 'Selective Logic',
        options: [
            { value: '0', label: 'AND ANY' },
            { value: '1', label: 'NOT ALL' },
            { value: '2', label: 'NOT ANY' },
            { value: '3', label: 'AND ALL' },
        ],
    },
    order: {
        canonical: 'insertion_order',
        aliases: ['insertion_order', 'order'],
        type: 'number',
        defaultValue: 100,
        label: 'Insertion Order',
    },
    position: {
        canonical: 'position',
        aliases: ['position'],
        type: 'position',
        defaultValue: 'after_char',
        label: 'Position',
        hint: 'Card values: before_char / after_char. SillyTavern positions: 0-7.',
    },
    depth: {
        canonical: 'depth',
        aliases: ['depth'],
        type: 'number',
        defaultValue: 4,
        label: 'Depth',
    },
    priority: {
        canonical: 'priority',
        aliases: ['priority'],
        type: 'number',
        label: 'Priority',
    },
    probability: {
        canonical: 'probability',
        aliases: ['probability'],
        type: 'number',
        defaultValue: 100,
        label: 'Probability (%)',
    },
    useProbability: {
        canonical: 'use_probability',
        aliases: ['useProbability', 'use_probability'],
        type: 'boolean',
        defaultValue: false,
        label: 'Use Probability',
    },
    caseSensitive: {
        canonical: 'case_sensitive',
        aliases: ['caseSensitive', 'case_sensitive'],
        type: 'tristate',
        label: 'Case Sensitive',
    },
    matchWholeWords: {
        canonical: 'match_whole_words',
        aliases: ['matchWholeWords', 'match_whole_words'],
        type: 'tristate',
        label: 'Match Whole Words',
    },
    useGroupScoring: {
        canonical: 'use_group_scoring',
        aliases: ['useGroupScoring', 'use_group_scoring'],
        type: 'tristate',
        label: 'Use Group Scoring',
    },
    group: {
        canonical: 'group',
        aliases: ['group'],
        type: 'string',
        defaultValue: '',
        label: 'Group',
    },
    groupWeight: {
        canonical: 'group_weight',
        aliases: ['groupWeight', 'group_weight'],
        type: 'number',
        defaultValue: 100,
        label: 'Group Weight',
    },
    groupOverride: {
        canonical: 'group_override',
        aliases: ['groupOverride', 'group_override'],
        type: 'boolean',
        defaultValue: false,
        label: 'Group Override',
    },
    scanDepth: {
        canonical: 'scan_depth',
        aliases: ['scanDepth', 'scan_depth'],
        type: 'number',
        label: 'Scan Depth',
        hint: 'Leave blank to inherit the book setting.',
    },
    useRegex: {
        canonical: 'use_regex',
        aliases: ['useRegex', 'use_regex'],
        type: 'boolean',
        defaultValue: false,
        label: 'Use Regex Keys',
    },
    excludeRecursion: {
        canonical: 'exclude_recursion',
        aliases: ['excludeRecursion', 'exclude_recursion'],
        type: 'boolean',
        defaultValue: false,
        label: 'Exclude from Recursion',
    },
    preventRecursion: {
        canonical: 'prevent_recursion',
        aliases: ['preventRecursion', 'prevent_recursion'],
        type: 'boolean',
        defaultValue: false,
        label: 'Prevent Further Recursion',
    },
    delayUntilRecursion: {
        canonical: 'delay_until_recursion',
        aliases: ['delayUntilRecursion', 'delay_until_recursion'],
        type: 'boolean',
        defaultValue: false,
        label: 'Delay Until Recursion',
    },
    automationId: {
        canonical: 'automation_id',
        aliases: ['automationId', 'automation_id'],
        type: 'string',
        defaultValue: '',
        label: 'Automation ID',
    },
    role: {
        canonical: 'role',
        aliases: ['role'],
        type: 'select',
        label: 'Role',
        allowEmpty: true,
        options: [
            { value: '0', label: 'System' },
            { value: '1', label: 'User' },
            { value: '2', label: 'Assistant' },
        ],
    },
    sticky: {
        canonical: 'sticky',
        aliases: ['sticky'],
        type: 'number',
        defaultValue: 0,
        label: 'Sticky',
    },
    cooldown: {
        canonical: 'cooldown',
        aliases: ['cooldown'],
        type: 'number',
        defaultValue: 0,
        label: 'Cooldown',
    },
    delay: {
        canonical: 'delay',
        aliases: ['delay'],
        type: 'number',
        defaultValue: 0,
        label: 'Delay',
    },
    secondaryKeys: {
        canonical: 'secondary_keys',
        aliases: ['secondary_keys', 'keysecondary', 'secondaryKeys'],
        type: 'array',
        defaultValue: [],
        label: 'Secondary Keys',
        hint: 'Optional filters used with Selective entries.',
    },
    characterFilter: {
        canonical: 'characterFilter',
        aliases: ['characterFilter', 'character_filter'],
        type: 'object',
        label: 'Character Filter (JSON)',
        hint: 'Optional SillyTavern character filter object.',
    },
};

/**
 * Entry editor groups. Basic name/keys/content are rendered separately.
 * @type {Array<{title: string, fields: string[]}>}
 */
export const LOREBOOK_ENTRY_SECTIONS = [
    {
        title: 'Activation',
        fields: ['enabled', 'constant', 'vectorized', 'selective', 'selectiveLogic'],
    },
    {
        title: 'Insertion & Probability',
        fields: ['order', 'position', 'depth', 'priority', 'probability', 'useProbability', 'role'],
    },
    {
        title: 'Matching',
        fields: ['caseSensitive', 'matchWholeWords', 'scanDepth', 'useRegex'],
    },
    {
        title: 'Grouping & Recursion',
        fields: ['group', 'groupWeight', 'groupOverride', 'useGroupScoring', 'excludeRecursion', 'preventRecursion', 'delayUntilRecursion'],
    },
    {
        title: 'Timing & Automation',
        fields: ['sticky', 'cooldown', 'delay', 'automationId', 'characterFilter'],
    },
];

/**
 * Returns true when a value is a JSON record rather than an array or scalar.
 * @param {unknown} value
 * @returns {boolean}
 */
function isRecord(value) {
    return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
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
 * Returns every object that can hold entry fields, with the entry metadata
 * first and the SillyTavern extensions object second. Card exports store most
 * advanced entry fields inside `extensions`, so both scopes must be read.
 * @param {Record<string, any>} meta
 * @returns {Record<string, any>[]}
 */
function getFieldScopes(meta) {
    const scopes = [meta];
    if (isRecord(meta?.extensions)) {
        scopes.push(meta.extensions);
    }
    return scopes;
}

/**
 * Returns the first existing alias value for a field definition. Top-level
 * metadata wins over an equivalent value inside `extensions`.
 * @param {Record<string, any>} meta
 * @param {LorebookFieldDefinition} definition
 * @returns {any}
 */
function readAliasValue(meta, definition) {
    for (const scope of getFieldScopes(meta)) {
        for (const alias of definition.aliases) {
            if (hasOwn(scope, alias)) {
                return scope[alias];
            }
        }

        for (const alias of definition.inverseAliases || []) {
            if (hasOwn(scope, alias)) {
                return !scope[alias];
            }
        }
    }

    return undefined;
}

/**
 * Reads one editable entry field, falling back to the definition default.
 * @param {Record<string, any>} meta
 * @param {string} key
 * @returns {any}
 */
export function readLorebookField(meta, key) {
    const definition = LOREBOOK_FIELD_DEFS[key];
    if (!definition) {
        return undefined;
    }

    const value = readAliasValue(meta && typeof meta === 'object' ? meta : {}, definition);
    return value !== undefined ? value : definition.defaultValue;
}

/**
 * Writes one editable entry field into every alias already present in the
 * entry metadata and its `extensions` object. When no alias exists in either
 * scope, the canonical top-level key is created. This avoids adding a second,
 * conflicting value when a SillyTavern-style entry already stores the field
 * inside `extensions`.
 * @param {Record<string, any>} meta
 * @param {string} key
 * @param {any} value
 */
export function writeLorebookField(meta, key, value) {
    const definition = LOREBOOK_FIELD_DEFS[key];
    if (!definition || !meta || typeof meta !== 'object') {
        return;
    }

    let updated = false;
    for (const scope of getFieldScopes(meta)) {
        const presentAliases = definition.aliases.filter((alias) => hasOwn(scope, alias));
        const presentInverseAliases = (definition.inverseAliases || []).filter((alias) => hasOwn(scope, alias));

        for (const alias of presentAliases) {
            scope[alias] = value;
            updated = true;
        }
        for (const alias of presentInverseAliases) {
            scope[alias] = !value;
            updated = true;
        }
    }

    if (!updated) {
        meta[definition.canonical] = value;
    }
}

/**
 * Returns true for metadata keys represented by first-class controls. Those
 * keys are excluded from the generic "additional fields" editor.
 * @param {string} key
 * @returns {boolean}
 */
export function isKnownLorebookMetaKey(key) {
    if (key === 'keys' || key === 'key' || key === 'content' || key === 'text'
        || key === 'comment' || key === 'memo' || key === 'name' || key === 'id'
        || key === 'extensions') {
        return true;
    }

    for (const definition of Object.values(LOREBOOK_FIELD_DEFS)) {
        if (definition.canonical === key
            || definition.aliases.includes(key)
            || (definition.inverseAliases || []).includes(key)) {
            return true;
        }
    }

    return false;
}

/**
 * Splits comma-separated text into a trimmed string array.
 * @param {unknown} value
 * @returns {string[]}
 */
export function parseCommaList(value) {
    if (Array.isArray(value)) {
        return value.map((item) => String(item || '').trim()).filter(Boolean);
    }

    return String(value || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
}

/**
 * Parses an optional numeric input. Empty values become null; invalid values
 * return undefined so callers can preserve the previous value.
 * @param {unknown} value
 * @returns {number | null | undefined}
 */
export function parseOptionalNumber(value) {
    const raw = String(value ?? '').trim();
    if (!raw) {
        return null;
    }

    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : undefined;
}
