/**
 * Upload Handler - Handles file uploads via drag & drop and file input
 */

export class UploadHandler {
  constructor(options = {}) {
    this.dropZone = options.dropZone;
    this.fileInput = options.fileInput;
    this.onFilesSelected = options.onFilesSelected || (() => {});
    this.onFileLoaded = options.onFileLoaded || (() => {});
    this.onAllFilesLoaded = options.onAllFilesLoaded || (() => {});
    this.onError = options.onError || (() => {});

    this.init();
  }

  /**
   * Initialize upload handlers
   */
  init() {
    if (this.dropZone) {
      this.setupDropZone();
    }

    if (this.fileInput) {
      this.setupFileInput();
    }
  }

  /**
   * Setup drag & drop zone
   */
  setupDropZone() {
    // Prevent default drag behaviors
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      this.dropZone.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
    });

    // Highlight drop zone when dragging over
    ['dragenter', 'dragover'].forEach(eventName => {
      this.dropZone.addEventListener(eventName, () => {
        this.dropZone.classList.add('drag-over');
      });
    });

    ['dragleave', 'drop'].forEach(eventName => {
      this.dropZone.addEventListener(eventName, () => {
        this.dropZone.classList.remove('drag-over');
      });
    });

    // Handle dropped files
    this.dropZone.addEventListener('drop', (e) => {
      const files = e.dataTransfer.files;
      this.handleFiles(files);
    });
  }

  /**
   * Setup file input
   */
  setupFileInput() {
    this.fileInput.addEventListener('change', (e) => {
      const files = e.target.files;
      this.handleFiles(files);
    });
  }

  /**
   * Handle selected files
   * @param {FileList} files - Selected files
   */
  handleFiles(files) {
    const validFiles = [];

    for (const file of files) {
      if (this.isValidSvgFile(file)) {
        validFiles.push(file);
      } else {
        this.onError(`Invalid file: ${file.name}. Please upload SVG files only.`);
      }
    }

    if (validFiles.length > 0) {
      this.onFilesSelected(validFiles);
      this.loadFiles(validFiles);
    }
  }

  /**
   * Check if file is a valid SVG
   * @param {File} file - File to validate
   * @returns {boolean} True if valid SVG
   */
  isValidSvgFile(file) {
    // Check file extension
    if (!file.name.toLowerCase().endsWith('.svg')) {
      return false;
    }

    // Check MIME type
    const validTypes = ['image/svg+xml', 'image/svg', 'text/xml', 'text/plain'];
    return validTypes.includes(file.type) || file.type === '';
  }

  /**
   * Load files and read their content
   * @param {Array} files - Array of File objects
   */
  async loadFiles(files) {
    for (const file of files) {
      try {
        const content = await this.readFile(file);
        this.onFileLoaded({
          name: file.name,
          content: content,
          size: file.size
        });
      } catch (error) {
        this.onError(`Error reading file ${file.name}: ${error.message}`);
      }
    }
    // Signal that all files have been loaded
    this.onAllFilesLoaded();
  }

  /**
   * Read file content
   * @param {File} file - File to read
   * @returns {Promise<string>} File content
   */
  readFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        resolve(e.target.result);
      };

      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };

      reader.readAsText(file);
    });
  }

  /**
   * Trigger file input click
   */
  triggerFileInput() {
    if (this.fileInput) {
      this.fileInput.click();
    }
  }

  /**
   * Reset file input
   */
  reset() {
    if (this.fileInput) {
      this.fileInput.value = '';
    }
  }
}
