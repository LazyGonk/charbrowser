import { describe, expect, it, vi } from 'vitest';

vi.mock('../../../src/dom.js', () => ({
    dom: {},
}));

vi.mock('../../../src/state.js', () => ({
    state: {
        cardEditorMode: 'view',
        selectedFile: null,
        currentDirectory: null,
        preserveEmptySelection: false,
    },
}));

vi.mock('../../../src/services/tauri-api.js', () => ({
    appendLlmIterationResponse: vi.fn(),
    clearLlmIterationHistory: vi.fn(),
    createPngCharacterCard: vi.fn(),
    getImageDataUrl: vi.fn(),
    getLlmIterationResponses: vi.fn(),
    pickImageFilePath: vi.fn(),
    pickOpenJsonPath: vi.fn(),
    pickSaveJsonPath: vi.fn(),
    pickSavePngPath: vi.fn(),
    readTextFile: vi.fn(),
    saveTextFile: vi.fn(),
    upsertPngCharacterCard: vi.fn(),
}));

vi.mock('../../../src/services/llm-service.js', () => ({
    generateFieldWithOpenAiCompatible: vi.fn(),
}));

vi.mock('../../../src/services/comfyui-service.js', () => ({
    executeComfyWorkflow: vi.fn(),
}));

vi.mock('../../../src/services/settings-service.js', () => ({
    loadSettings: vi.fn(() => ({})),
    resolveLlmProvider: vi.fn(() => 'openai'),
}));

vi.mock('../../../src/constants.js', () => ({
    IMAGE_PORTRAIT_PRESETS: [],
}));

vi.mock('../../../src/utils/file-utils.js', () => ({
    getFileName: vi.fn((path) => path),
}));

vi.mock('../../../src/ui/folder-view.js', () => ({
    selectFileInList: vi.fn(),
    updateNewCardEntryVisibility: vi.fn(),
}));

vi.mock('../../../src/ui/preview.js', () => ({
    resetPreviewStage: vi.fn(),
    setPreviewFileInfo: vi.fn(),
    showPreviewImageDataUrl: vi.fn(),
}));

vi.mock('../../../src/ui/metadata-panel.js', () => ({
    setAdditionalInfoVisibility: vi.fn(),
    setFileInfoVisibility: vi.fn(),
}));

describe('card-editor detectSchemaVersion', () => {
    it('detects plain v1 payload shape as schema 1.0', async () => {
        const { detectSchemaVersion } = await import('../../../src/ui/card-editor.js');

        const schema = detectSchemaVersion({
            name: 'Test Character',
            description: 'Description',
            personality: 'Personality',
            scenario: 'Scenario',
            first_mes: 'Hello there',
            mes_example: '<START>Example message',
        });

        expect(schema).toBe('1.0');
    });

    it('still detects wrapped v2 and v3 schemas', async () => {
        const { detectSchemaVersion } = await import('../../../src/ui/card-editor.js');

        expect(detectSchemaVersion({ spec: 'chara_card_v2', spec_version: '2.0', data: {} })).toBe('2.0');
        expect(detectSchemaVersion({ spec: 'chara_card_v3', spec_version: '3.0', data: {} })).toBe('3.0');
    });

    it('recognizes wrapped card payloads as card-like after unwrapping', async () => {
        const { isCardLike, unwrapCardData } = await import('../../../src/ui/card-editor.js');
        const payload = {
            spec: 'chara_card_v3',
            spec_version: '3.0',
            data: {
                name: 'Unit Test Character',
                description: 'Test description',
                first_mes: 'Hello',
            },
        };

        expect(isCardLike(unwrapCardData(payload))).toBe(true);
    });

    it('rejects non-card JSON payloads', async () => {
        const { isCardLike } = await import('../../../src/ui/card-editor.js');
        expect(isCardLike({ foo: 'bar' })).toBe(false);
    });
});

describe('card-editor buildCardPayload merge', () => {
    it('uses the supplied base payload and preserves advanced fields', async () => {
        const { buildCardPayload } = await import('../../../src/ui/card-editor.js');
        const form = {
            schemaVersion: '3.0',
            name: 'Edited',
            description: 'Edited description',
            firstMes: 'Hello',
            creatorNotes: '',
            scenario: '',
            tags: [],
            characterBook: [],
        };
        const base = {
            spec: 'chara_card_v3',
            spec_version: '3.0',
            data: {
                name: 'Original',
                description: 'Original description',
                personality: 'Keep me',
                mes_example: 'Keep example',
                alternate_greetings: ['Keep greeting'],
                extensions: { keep: true },
            },
        };

        const result = buildCardPayload(form, base);

        expect(result.data.name).toBe('Edited');
        expect(result.data.personality).toBe('Keep me');
        expect(result.data.mes_example).toBe('Keep example');
        expect(result.data.alternate_greetings).toEqual(['Keep greeting']);
        expect(result.data.extensions).toEqual({ keep: true });
    });

    it('still builds a complete new card without a base payload', async () => {
        const { buildCardPayload } = await import('../../../src/ui/card-editor.js');
        const result = buildCardPayload({
            schemaVersion: '2.0',
            name: 'New',
            description: 'New description',
            firstMes: 'Hello',
            creatorNotes: '',
            scenario: '',
            tags: [],
            characterBook: [],
        }, null);

        expect(result.spec).toBe('chara_card_v2');
        expect(result.data.name).toBe('New');
        expect(result.data.personality).toBe('');
        expect(result.data.extensions).toEqual({});
    });
});
