/**
 * Batch Handler - Handles batch conversion of multiple SVG files
 */

export class BatchHandler {
  constructor(options = {}) {
    this.onProgress = options.onProgress || (() => {});
    this.onComplete = options.onComplete || (() => {});
    this.onError = options.onError || (() => {});

    this.queue = [];
    this.results = [];
    this.errors = [];
    this.isProcessing = false;
  }

  /**
   * Add files to batch queue
   * @param {Array} files - Array of file objects with name and content
   */
  addFiles(files) {
    this.queue.push(...files);
  }

  /**
   * Clear the queue
   */
  clear() {
    this.queue = [];
    this.results = [];
    this.errors = [];
  }

  /**
   * Get queue size
   * @returns {number} Queue size
   */
  getQueueSize() {
    return this.queue.length;
  }

  /**
   * Get results count
   * @returns {number} Results count
   */
  getResultsCount() {
    return this.results.length;
  }

  /**
   * Get errors count
   * @returns {number} Errors count
   */
  getErrorsCount() {
    return this.errors.length;
  }

  /**
   * Start batch processing
   * @param {Function} convertFn - Conversion function
   */
  async processAll(convertFn) {
    if (this.isProcessing) {
      return;
    }

    this.isProcessing = true;
    this.results = [];
    this.errors = [];

    for (let i = 0; i < this.queue.length; i++) {
      const file = this.queue[i];

      this.onProgress({
        current: i + 1,
        total: this.queue.length,
        fileName: file.name
      });

      try {
        const result = await this.convertFile(file, convertFn);
        this.results.push(result);
      } catch (error) {
        this.errors.push({
          file: file.name,
          error: error.message
        });
        this.onError(file.name, error);
      }
    }

    this.isProcessing = false;
    this.onComplete({
      results: this.results,
      errors: this.errors
    });
  }

  /**
   * Convert a single file
   * @param {Object} file - File object with name and content
   * @param {Function} convertFn - Conversion function
   * @returns {Promise<Object>} Conversion result
   */
  async convertFile(file, convertFn) {
    return await convertFn(file.content, file.name);
  }

  /**
   * Generate ZIP file with all results
   * @returns {Promise<Blob>} ZIP blob
   */
  async generateZip() {
    // Try to use JSZip if available, otherwise return individual files
    if (typeof JSZip !== 'undefined') {
      const zip = new JSZip();

      // Add successful conversions
      for (const result of this.results) {
        const filename = this.getXmlFileName(result.originalName);
        zip.file(filename, result.xml);
      }

      // Add error report if there are errors
      if (this.errors.length > 0) {
        const report = this.generateErrorReport();
        zip.file('error_report.txt', report);
      }

      return await zip.generateAsync({ type: 'blob' });
    } else {
      // Fallback: return null if JSZip not available
      console.warn('JSZip not available. Cannot create ZIP file.');
      return null;
    }
  }

  /**
   * Generate error report
   * @returns {string} Error report text
   */
  generateErrorReport() {
    let report = 'SVG to Vector Drawable - Conversion Report\n';
    report += '=' .repeat(50) + '\n\n';

    report += `Successful conversions: ${this.results.length}\n`;
    report += `Failed conversions: ${this.errors.length}\n\n`;

    if (this.errors.length > 0) {
      report += 'Errors:\n';
      report += '-'.repeat(20) + '\n';
      for (const error of this.errors) {
        report += `\nFile: ${error.file}\n`;
        report += `Error: ${error.error}\n`;
      }
    }

    return report;
  }

  /**
   * Get XML filename from SVG filename
   * @param {string} svgName - Original SVG filename
   * @returns {string} XML filename
   */
  getXmlFileName(svgName) {
    return svgName.replace(/\.svg$/i, '.xml');
  }

  /**
   * Download ZIP file
   */
  async downloadZip() {
    const zip = await this.generateZip();
    if (!zip) {
      // Fallback: download individual files
      this.downloadIndividualFiles();
      return;
    }

    const url = URL.createObjectURL(zip);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'vector_drawables.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  /**
   * Download individual files (fallback)
   */
  downloadIndividualFiles() {
    // Add a small delay between downloads to avoid browser blocking
    this.results.forEach((result, index) => {
      setTimeout(() => {
        const filename = this.getXmlFileName(result.originalName);
        const blob = new Blob([result.xml], { type: 'text/xml' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }, index * 200);
    });
  }

  /**
   * Check if processing
   * @returns {boolean} True if processing
   */
  isProcessing() {
    return this.isProcessing;
  }
}
