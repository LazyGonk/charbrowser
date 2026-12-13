import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/dom.js', () => ({
    dom: {
        dropZone: { style: {} },
        metadataView: { style: {} },
        clearSelectionBtn: { style: {} },
    },
}));

vi.mock('../../src/state.js', () => ({
    state: {
        cardEditorMode: 'view',
        selectedFile: null,
        currentDirectory: null,
        preserveEmptySelection: false,
        metadataLoadToken: 0,
        embeddedJsonEntries: [],
        textEntries: [],
    },
}));

vi.mock('../../src/services/metadata-service.js', () => ({
    loadEmbeddedJsonEntries: vi.fn(),
    loadFileMetadataData: vi.fn(),
}));

vi.mock('../../src/services/tauri-api.js', () => ({
    getImageDataUrl: vi.fn(),
    pickDirectory: vi.fn(),
    pickOpenJsonPath: vi.fn(),
    readTextFile: vi.fn(),
}));

vi.mock('../../src/utils/metadata-utils.js', () => ({
    collectCopyableMetadataPairs: vi.fn(() => []),
}));

vi.mock('../../src/ui/folder-view.js', () => ({
    applyFolderFilters: vi.fn(),
    initFolderFilters: vi.fn(),
    loadDirectory: vi.fn(),
    selectFileInList: vi.fn(),
    setCreateNewCardHandler: vi.fn(),
    deleteSelectedFile: vi.fn(),
    updateNewCardEntryVisibility: vi.fn(),
}));

vi.mock('../../src/ui/embedded-json.js', () => ({
    getPreferredEmbeddedJsonText: vi.fn(),
    initEmbeddedJsonUI: vi.fn(),
    loadEmbeddedBase64Json: vi.fn(),
    updateCharacterTextPanel: vi.fn(),
}));

vi.mock('../../src/ui/drag-drop.js', () => ({
    initDragDrop: vi.fn(),
}));

vi.mock('../../src/ui/keyboard-nav.js', () => ({
    initKeyboardNavigation: vi.fn(),
    isTextEditingContext: vi.fn(() => false),
}));

vi.mock('../../src/ui/bulk-edit-modal.js', () => ({
    initBulkEditModal: vi.fn(),
}));

vi.mock('../../src/ui/licenses-modal.js', () => ({
    initLicensesModal: vi.fn(),
}));

vi.mock('../../src/ui/metadata-panel.js', () => ({
    displayMetadata: vi.fn(),
}));

vi.mock('../../src/ui/preview.js', () => ({
    setPreviewFileInfoDetails: vi.fn(),
    updatePreview: vi.fn(),
}));

vi.mock('../../src/ui/resizable-layout.js', () => ({
    initResizableLayout: vi.fn(),
}));

vi.mock('../../src/ui/settings-modal.js', () => ({
    initSettingsModal: vi.fn(),
}));

vi.mock('../../src/ui/assistant.js', () => ({
    initAssistantUI: vi.fn(),
    isAssistantPanelOpen: vi.fn(() => false),
}));

vi.mock('../../src/services/settings-service.js', () => ({
    initializeSettings: vi.fn(),
    loadSettings: vi.fn(),
}));

vi.mock('../../src/ui/text-entries.js', () => ({
    loadTextEntries: vi.fn(),
}));

vi.mock('../../src/ui/card-editor.js', () => ({
    confirmCardEditorExit: vi.fn(async () => true),
    discardUnsavedCardChanges: vi.fn(),
    hideCardEditor: vi.fn(),
    initCardEditor: vi.fn(),
    findCardPayload: vi.fn(),
    handleCreateModeJsonPathDrop: vi.fn(),
    importJsonText: vi.fn(),
    isCardLike: vi.fn(),
    openTextIntakeFromFile: vi.fn(),
    openTextIntakeFromText: vi.fn(),
    populateFromCard: vi.fn(),
    setCreateImageFromDataUrl: vi.fn(),
    setCreateImageFromFile: vi.fn(),
    setStatus: vi.fn(),
    requestCardEditorConfirmation: vi.fn(),
    startCreateCardMode: vi.fn(),
    stopCreateCardMode: vi.fn(),
    syncCardEditorFromSelection: vi.fn(),
    unwrapCardData: vi.fn(),
}));

let loadFileMetadata;
let state;
let loadFileMetadataData;
let hideCardEditor;
let syncCardEditorFromSelection;
let loadEmbeddedBase64Json;
let updateCharacterTextPanel;
let loadTextEntries;

const AUDIO_PATH = '/music/song.flac';

/**
 * Imports the modules under test after Vitest has registered all mocks.
 */
async function loadModules() {
    ({ loadFileMetadata } = await import('../../src/init.js'));
    ({ state } = await import('../../src/state.js'));
    ({ loadFileMetadataData } = await import('../../src/services/metadata-service.js'));
    ({ hideCardEditor, syncCardEditorFromSelection } = await import('../../src/ui/card-editor.js'));
    ({ loadEmbeddedBase64Json, updateCharacterTextPanel } = await import('../../src/ui/embedded-json.js'));
    ({ loadTextEntries } = await import('../../src/ui/text-entries.js'));
}

/**
 * Builds the metadata payload returned by the mocked backend.
 * @param {{lyrics?: string}} formatSpecific
 */
function buildAudioMetadata(formatSpecific = {}) {
    return {
        file_name: 'song.flac',
        file_path: AUDIO_PATH,
        file_size: 4096,
        file_type: 'Audio',
        format_specific: formatSpecific,
    };
}

describe('loadFileMetadata panel synchronization', () => {
    beforeEach(async () => {
        vi.clearAllMocks();
        await loadModules();
        Object.assign(state, {
            cardEditorMode: 'view',
            selectedFile: '/music/previous-card.png',
            currentDirectory: '/music',
            preserveEmptySelection: false,
            metadataLoadToken: 0,
            embeddedJsonEntries: [],
            textEntries: [],
        });
    });

    it('hides and re-syncs the card editor when audio lyrics are present', async () => {
        loadFileMetadataData.mockResolvedValue(buildAudioMetadata({ lyrics: 'la la la' }));

        await loadFileMetadata(AUDIO_PATH, { autoSelected: true });

        expect(hideCardEditor).toHaveBeenCalled();
        expect(loadEmbeddedBase64Json).toHaveBeenCalledWith(AUDIO_PATH, 'flac');
        expect(syncCardEditorFromSelection).toHaveBeenCalledWith({
            filePath: AUDIO_PATH,
            ext: 'flac',
            entries: [],
        });
        expect(loadTextEntries).toHaveBeenCalledWith(AUDIO_PATH, 'flac');
        expect(updateCharacterTextPanel).toHaveBeenCalledWith('la la la', null, 'Lyrics');
    });

    it('still syncs the card editor for audio without lyrics', async () => {
        loadFileMetadataData.mockResolvedValue(buildAudioMetadata());

        await loadFileMetadata(AUDIO_PATH, { autoSelected: true });

        expect(syncCardEditorFromSelection).toHaveBeenCalledWith({
            filePath: AUDIO_PATH,
            ext: 'flac',
            entries: [],
        });
        expect(updateCharacterTextPanel).not.toHaveBeenCalled();
    });
});
