/**
 * Code Editor - Handles code input and output
 */

export class CodeEditor {
  constructor(options = {}) {
    this.inputElement = options.inputElement;
    this.outputElement = options.outputElement;
    this.convertButton = options.convertButton;
    this.copyButton = options.copyButton;
    this.downloadButton = options.downloadButton;
    this.clearButton = options.clearButton;
    this.onConvert = options.onConvert || (() => {});

    this.init();
  }

  /**
   * Initialize code editor
   */
  init() {
    if (this.convertButton) {
      this.convertButton.addEventListener('click', () => {
        this.handleConvert();
      });
    }

    if (this.copyButton) {
      this.copyButton.addEventListener('click', () => {
        this.copyOutput();
      });
    }

    if (this.downloadButton) {
      this.downloadButton.addEventListener('click', () => {
        this.downloadOutput();
      });
    }

    if (this.clearButton) {
      this.clearButton.addEventListener('click', () => {
        this.clearAll();
      });
    }

    // Auto-resize textareas
    if (this.inputElement) {
      this.inputElement.addEventListener('input', () => {
        this.autoResize(this.inputElement);
      });
    }
  }

  /**
   * Handle convert button click
   */
  handleConvert() {
    const svgCode = this.getInput();
    if (svgCode.trim()) {
      this.onConvert(svgCode);
    }
  }

  /**
   * Get input SVG code
   * @returns {string} Input code
   */
  getInput() {
    return this.inputElement ? this.inputElement.value : '';
  }

  /**
   * Set input SVG code
   * @param {string} code - SVG code
   */
  setInput(code) {
    if (this.inputElement) {
      this.inputElement.value = code;
      this.autoResize(this.inputElement);
    }
  }

  /**
   * Set output Vector Drawable code
   * @param {string} code - Vector Drawable XML code
   */
  setOutput(code) {
    if (this.outputElement) {
      this.outputElement.value = code;
      this.autoResize(this.outputElement);
    }
  }

  /**
   * Get output code
   * @returns {string} Output code
   */
  getOutput() {
    return this.outputElement ? this.outputElement.value : '';
  }

  /**
   * Copy output to clipboard
   */
  async copyOutput() {
    const output = this.getOutput();
    if (!output) return;

    try {
      await navigator.clipboard.writeText(output);
      this.showCopyFeedback(true);
    } catch (error) {
      // Fallback for older browsers
      this.fallbackCopy(output);
    }
  }

  /**
   * Fallback copy method
   * @param {string} text - Text to copy
   */
  fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();

    try {
      document.execCommand('copy');
      this.showCopyFeedback(true);
    } catch (error) {
      this.showCopyFeedback(false);
    }

    document.body.removeChild(textarea);
  }

  /**
   * Show copy feedback
   * @param {boolean} success - Whether copy was successful
   */
  showCopyFeedback(success) {
    if (!this.copyButton) return;

    const originalText = this.copyButton.textContent;
    this.copyButton.textContent = success ? 'Copied!' : 'Failed';
    this.copyButton.classList.add(success ? 'success' : 'error');

    setTimeout(() => {
      this.copyButton.textContent = originalText;
      this.copyButton.classList.remove('success', 'error');
    }, 2000);
  }

  /**
   * Download output as XML file
   * @param {string} filename - Optional filename
   */
  downloadOutput(filename = 'vector_drawable.xml') {
    const output = this.getOutput();
    if (!output) return;

    const blob = new Blob([output], { type: 'text/xml' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  /**
   * Clear all inputs and outputs
   */
  clearAll() {
    if (this.inputElement) {
      this.inputElement.value = '';
      this.autoResize(this.inputElement);
    }
    if (this.outputElement) {
      this.outputElement.value = '';
      this.autoResize(this.outputElement);
    }
  }

  /**
   * Auto-resize textarea
   * @param {HTMLTextAreaElement} textarea - Textarea to resize
   */
  autoResize(textarea) {
    textarea.style.height = 'auto';
    textarea.style.height = textarea.scrollHeight + 'px';
  }

  /**
   * Set loading state
   * @param {boolean} loading - Loading state
   */
  setLoading(loading) {
    if (this.convertButton) {
      this.convertButton.disabled = loading;
      this.convertButton.textContent = loading ? 'Converting...' : 'Convert';
    }
  }
}
