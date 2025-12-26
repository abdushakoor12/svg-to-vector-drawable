/**
 * Main Application Entry Point
 */

import { SvgParser } from './converter/svg-parser.js';
import { VdGenerator } from './converter/vd-generator.js';
import { UnsupportedChecker } from './validators/unsupported-checker.js';
import { UploadHandler } from './ui/upload-handler.js';
import { CodeEditor } from './ui/code-editor.js';
import { BatchHandler } from './ui/batch-handler.js';

class App {
  constructor() {
    this.mode = 'single'; // 'single' or 'batch'
    this.parser = new SvgParser();
    this.generator = new VdGenerator();
    this.checker = new UnsupportedChecker();
    this.batchHandler = new BatchHandler({
      onProgress: this.handleBatchProgress.bind(this),
      onComplete: this.handleBatchComplete.bind(this),
      onError: this.handleBatchError.bind(this)
    });

    this.init();
  }

  /**
   * Initialize application
   */
  init() {
    // Initialize upload handler
    this.uploadHandler = new UploadHandler({
      dropZone: document.getElementById('dropZone'),
      fileInput: document.getElementById('fileInput'),
      onFilesSelected: this.handleFilesSelected.bind(this),
      onFileLoaded: this.handleFileLoaded.bind(this),
      onAllFilesLoaded: this.handleAllFilesLoaded.bind(this),
      onError: this.handleError.bind(this)
    });

    // Initialize code editor
    this.codeEditor = new CodeEditor({
      inputElement: document.getElementById('svgInput'),
      outputElement: document.getElementById('xmlOutput'),
      convertButton: document.getElementById('convertButton'),
      copyButton: document.getElementById('copyButton'),
      downloadButton: document.getElementById('downloadButton'),
      clearButton: document.getElementById('clearButton'),
      onConvert: this.handleConvert.bind(this)
    });

    // Setup mode toggle
    this.setupModeToggle();

    // Setup paste button
    document.getElementById('pasteButton').addEventListener('click', () => {
      this.handlePaste();
    });

    // Setup browse button
    document.getElementById('browseButton').addEventListener('click', () => {
      this.uploadHandler.triggerFileInput();
    });

    // Setup batch download button
    document.getElementById('batchDownloadButton').addEventListener('click', () => {
      this.batchHandler.downloadZip();
    });
  }

  /**
   * Setup mode toggle between single and batch
   */
  setupModeToggle() {
    const modeButtons = document.querySelectorAll('.mode-button');
    const codeEditorSection = document.getElementById('codeEditorSection');

    modeButtons.forEach(button => {
      button.addEventListener('click', () => {
        const mode = button.dataset.mode;
        this.setMode(mode);
      });
    });
  }

  /**
   * Set application mode
   * @param {string} mode - 'single' or 'batch'
   */
  setMode(mode) {
    this.mode = mode;

    // Update button states
    document.querySelectorAll('.mode-button').forEach(button => {
      button.classList.toggle('active', button.dataset.mode === mode);
    });

    // Show/hide code editor based on mode
    const codeEditorSection = document.getElementById('codeEditorSection');
    if (mode === 'batch') {
      codeEditorSection.classList.add('hidden');
    } else {
      codeEditorSection.classList.remove('hidden');
    }

    // Reset state
    this.reset();
  }

  /**
   * Handle files selected (for batch mode)
   * @param {Array} files - Selected files
   */
  handleFilesSelected(files) {
    if (this.mode === 'batch' && files.length > 0) {
      this.batchHandler.clear();
      this.showBatchProgress();
    }
  }

  /**
   * Handle file loaded
   * @param {Object} fileData - File data with name, content, size
   */
  handleFileLoaded(fileData) {
    if (this.mode === 'single') {
      // Single mode: load SVG into input
      this.codeEditor.setInput(fileData.content);
    } else {
      // Batch mode: add to batch queue
      this.batchHandler.addFiles([fileData]);
    }
  }

  /**
   * Handle all files loaded - trigger batch processing
   */
  handleAllFilesLoaded() {
    if (this.mode === 'batch') {
      // Start batch processing
      this.batchHandler.processAll(async (fileContent, fileName) => {
        const parser = new SvgParser();
        const generator = new VdGenerator();
        const svgData = parser.parse(fileContent);
        const xml = generator.generate(svgData);
        return {
          originalName: fileName,
          xml: xml
        };
      });
    }
  }

  /**
   * Handle paste button
   */
  async handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      this.codeEditor.setInput(text);
    } catch (error) {
      this.handleError('Unable to paste from clipboard. Please use Ctrl+V to paste.');
    }
  }

  /**
   * Handle convert button click
   * @param {string} svgCode - SVG code to convert
   */
  handleConvert(svgCode) {
    try {
      // Check for unsupported features
      const warnings = this.checker.check(svgCode);
      this.displayWarnings(warnings);

      // Parse SVG
      const svgData = this.parser.parse(svgCode);

      // Generate Vector Drawable
      const xml = this.generator.generate(svgData);

      // Set output
      this.codeEditor.setOutput(xml);

    } catch (error) {
      this.handleError(error.message);
    }
  }

  /**
   * Handle batch progress
   * @param {Object} progress - Progress data
   */
  handleBatchProgress(progress) {
    const { current, total, fileName } = progress;
    const percentage = (current / total) * 100;

    document.getElementById('progressBar').style.width = `${percentage}%`;
    document.getElementById('progressText').textContent =
      `Processing ${fileName} (${current}/${total})...`;
  }

  /**
   * Handle batch complete
   * @param {Object} result - Result with results and errors arrays
   */
  handleBatchComplete(result) {
    const { results, errors } = result;

    // Hide progress, show results
    this.hideBatchProgress();
    this.showBatchResults();

    // Update stats
    document.getElementById('batchStats').textContent =
      `${results.length} converted, ${errors.length} failed`;

    // Build file list
    const fileList = document.getElementById('fileList');
    fileList.innerHTML = '';

    for (const result of results) {
      const item = this.createFileItem(result.originalName, 'success');
      fileList.appendChild(item);
    }

    for (const error of errors) {
      const item = this.createFileItem(error.file, 'error', error.error);
      fileList.appendChild(item);
    }
  }

  /**
   * Handle batch error
   * @param {string} fileName - File name
   * @param {Error} error - Error object
   */
  handleBatchError(fileName, error) {
    console.error(`Error converting ${fileName}:`, error);
  }

  /**
   * Create file list item
   * @param {string} name - File name
   * @param {string} status - Status (success or error)
   * @param {string} message - Optional error message
   * @returns {HTMLElement} File item element
   */
  createFileItem(name, status, message = '') {
    const div = document.createElement('div');
    div.className = 'file-item';
    div.innerHTML = `
      <span class="file-item-name">${name}</span>
      <span class="file-item-status ${status}">
        ${status === 'success' ? '✓ Converted' : '✗ ' + message}
      </span>
    `;
    return div;
  }

  /**
   * Display warnings
   * @param {Array} warnings - Array of warning objects
   */
  displayWarnings(warnings) {
    const section = document.getElementById('warningsSection');
    const summary = document.getElementById('warningsSummary');
    const list = document.getElementById('warningsList');

    if (warnings.length === 0) {
      section.classList.add('hidden');
      return;
    }

    section.classList.remove('hidden');
    summary.textContent = new this.checker().getSummary();
    list.innerHTML = this.checker.getWarningsHTML();
  }

  /**
   * Show error message
   * @param {string} message - Error message
   */
  handleError(message) {
    alert(`Error: ${message}`);
  }

  /**
   * Reset application state
   */
  reset() {
    this.codeEditor.clearAll();
    document.getElementById('warningsSection').classList.add('hidden');
    document.getElementById('batchProgressSection').classList.add('hidden');
    document.getElementById('batchResultsSection').classList.add('hidden');
    this.batchHandler.clear();
  }

  /**
   * Show batch progress section
   */
  showBatchProgress() {
    document.getElementById('batchProgressSection').classList.remove('hidden');
    document.getElementById('batchResultsSection').classList.add('hidden');
  }

  /**
   * Hide batch progress section
   */
  hideBatchProgress() {
    document.getElementById('batchProgressSection').classList.add('hidden');
  }

  /**
   * Show batch results section
   */
  showBatchResults() {
    document.getElementById('batchResultsSection').classList.remove('hidden');
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new App();
});
