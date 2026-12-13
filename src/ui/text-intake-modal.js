/**
 * Draft Intake review modal.
 *
 * Architectural context: parsing lives in text-intake-service.js. This module
 * owns the review sheet and calls back with only the proposals the user ticked.
 */

import { dom } from '../dom.js';
import { parseIntakeText } from '../services/text-intake-service.js';

/** @type {ReturnType<typeof parseIntakeText> | null} */
let currentResult = null;
/** @type {((payload: {proposals: any[], leftover: string, leftoverTarget: string}) => void) | null} */
let applyHandler = null;
let initialized = false;

/**
 * Closes and resets the intake modal.
 */
function closeTextIntakeModal() {
    if (dom.textIntakeModal) {
        dom.textIntakeModal.style.display = 'none';
        dom.textIntakeModal.setAttribute('aria-hidden', 'true');
    }
    currentResult = null;
}

/**
 * Renders one proposal row with a checkbox and preview.
 * @param {any} proposal
 * @returns {HTMLElement}
 */
function createProposalRow(proposal) {
    const label = document.createElement('label');
    label.className = 'text-intake-proposal';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = proposal.confidence === 'high';
    checkbox.dataset.intakeField = proposal.field;

    const content = document.createElement('div');
    content.className = 'text-intake-proposal-content';

    const heading = document.createElement('div');
    heading.className = 'text-intake-proposal-heading';

    const name = document.createElement('strong');
    name.textContent = proposal.label;

    const badge = document.createElement('span');
    badge.className = `text-intake-badge is-${proposal.confidence}`;
    badge.textContent = proposal.confidence === 'high' ? 'High confidence' : 'Check this';

    const source = document.createElement('span');
    source.className = 'text-intake-source';
    source.textContent = proposal.source;

    heading.append(name, badge, source);

    const preview = document.createElement('div');
    preview.className = 'text-intake-preview';
    preview.textContent = proposal.preview;

    content.append(heading, preview);
    label.append(checkbox, content);
    return label;
}

/**
 * Renders the parsed proposals and unmatched-text controls.
 */
function renderIntakeResults() {
    if (!dom.textIntakeProposals || !currentResult) {
        return;
    }

    dom.textIntakeProposals.innerHTML = '';
    for (const proposal of currentResult.proposals) {
        dom.textIntakeProposals.appendChild(createProposalRow(proposal));
    }

    const hasLeftover = currentResult.leftover.trim().length > 0;
    if (dom.textIntakeIncludeLeftover) {
        dom.textIntakeIncludeLeftover.disabled = !hasLeftover;
        dom.textIntakeIncludeLeftover.checked = false;
    }
    if (dom.textIntakeLeftoverTarget) {
        dom.textIntakeLeftoverTarget.disabled = !hasLeftover;
    }
    if (dom.textIntakeLeftoverPreview) {
        dom.textIntakeLeftoverPreview.textContent = hasLeftover
            ? currentResult.leftover
            : 'No unmatched text.';
    }
    if (dom.textIntakeApplyBtn) {
        dom.textIntakeApplyBtn.disabled = currentResult.proposals.length === 0 && !hasLeftover;
    }
    if (dom.textIntakeResults) {
        dom.textIntakeResults.style.display = 'block';
    }
}

/**
 * Parses the textarea and renders the review sheet.
 */
function analyzeInput() {
    const text = String(dom.textIntakeInput?.value || '');
    currentResult = parseIntakeText(text);
    renderIntakeResults();

    if (!dom.textIntakeStatus) {
        return;
    }

    const count = currentResult.proposals.length;
    if (count === 0) {
        dom.textIntakeStatus.textContent = currentResult.warnings[0] || 'No fields detected.';
        return;
    }

    const warnings = currentResult.warnings.length > 0 ? ` ${currentResult.warnings.join(' ')}` : '';
    dom.textIntakeStatus.textContent = `Detected ${count} field${count === 1 ? '' : 's'}. Review what to apply.${warnings}`;
}

/**
 * Applies the ticked proposals and optional unmatched text.
 */
function applySelection() {
    if (!currentResult || !dom.textIntakeProposals) {
        return;
    }

    const selectedFields = new Set();
    const checkboxes = dom.textIntakeProposals.querySelectorAll('input[data-intake-field]');
    for (const checkbox of checkboxes) {
        if (checkbox instanceof HTMLInputElement && checkbox.checked) {
            selectedFields.add(String(checkbox.dataset.intakeField || ''));
        }
    }

    const proposals = currentResult.proposals.filter((proposal) => selectedFields.has(proposal.field));
    const includeLeftover = Boolean(dom.textIntakeIncludeLeftover?.checked);
    const leftover = includeLeftover ? currentResult.leftover : '';
    const leftoverTarget = String(dom.textIntakeLeftoverTarget?.value || 'creatorNotes');

    applyHandler?.({ proposals, leftover, leftoverTarget });
    closeTextIntakeModal();
}

/**
 * Wires modal controls once.
 */
export function initTextIntakeModal() {
    if (initialized) {
        return;
    }
    initialized = true;

    dom.textIntakeAnalyzeBtn?.addEventListener('click', () => {
        analyzeInput();
    });

    dom.textIntakeApplyBtn?.addEventListener('click', () => {
        applySelection();
    });

    dom.textIntakeCloseBtn?.addEventListener('click', () => {
        closeTextIntakeModal();
    });

    dom.textIntakeModal?.addEventListener('click', (event) => {
        if (event.target === dom.textIntakeModal) {
            closeTextIntakeModal();
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && dom.textIntakeModal?.style.display === 'flex') {
            closeTextIntakeModal();
        }
    });
}

/**
 * Opens the intake modal and resets its state.
 * @param {{onApply: (payload: {proposals: any[], leftover: string, leftoverTarget: string}) => void, initialText?: string}} options
 */
export function openTextIntakeModal(options) {
    applyHandler = typeof options?.onApply === 'function' ? options.onApply : null;
    currentResult = null;

    if (dom.textIntakeInput) {
        dom.textIntakeInput.value = String(options?.initialText || '');
    }
    if (dom.textIntakeStatus) {
        dom.textIntakeStatus.textContent = '';
    }
    if (dom.textIntakeResults) {
        dom.textIntakeResults.style.display = 'none';
    }
    if (dom.textIntakeProposals) {
        dom.textIntakeProposals.innerHTML = '';
    }
    if (dom.textIntakeIncludeLeftover) {
        dom.textIntakeIncludeLeftover.checked = false;
    }

    if (dom.textIntakeModal) {
        dom.textIntakeModal.style.display = 'flex';
        dom.textIntakeModal.setAttribute('aria-hidden', 'false');
    }
    dom.textIntakeInput?.focus();
}
