/**
 * Unsupported Feature Checker - Detects unsupported SVG features
 */

export class UnsupportedChecker {
  constructor() {
    this.unsupportedFeatures = {
      gradients: ['lineargradient', 'radialgradient', 'defs'],
      filters: ['filter', 'fegaussianblur', 'fedropshadow', 'fecolormatrix', 'feblend'],
      text: ['text', 'textpath', 'tspan'],
      patterns: ['pattern'],
      masks: ['mask'],
      images: ['image'],
      clips: ['clippath', 'clip-path'],
      advanced: ['use', 'foreignobject', 'switch', 'symbol']
    };

    this.detectedWarnings = [];
  }

  /**
   * Check SVG document for unsupported features
   * @param {string} svgString - SVG content
   * @returns {Array} Array of warnings
   */
  check(svgString) {
    this.detectedWarnings = [];

    const parser = new DOMParser();
    const doc = parser.parseFromString(svgString, 'image/svg+xml');

    // Check for parse errors
    const parserError = doc.querySelector('parsererror');
    if (parserError) {
      this.detectedWarnings.push({
        type: 'error',
        category: 'parse-error',
        message: 'Invalid SVG: Unable to parse XML'
      });
      return this.detectedWarnings;
    }

    // Traverse DOM and check for unsupported elements
    this.traverseElement(doc.documentElement);

    return this.detectedWarnings;
  }

  /**
   * Check parsed SVG children for unsupported features
   * @param {HTMLCollection} children - Collection of child elements
   * @returns {Array} Array of warnings
   */
  checkChildren(children) {
    this.detectedWarnings = [];

    for (const child of children) {
      this.checkElement(child);
    }

    return this.detectedWarnings;
  }

  /**
   * Traverse DOM tree recursively
   * @param {Element} element - Root element
   */
  traverseElement(element) {
    if (!element) return;

    this.checkElement(element);

    // Recursively check children
    for (const child of element.children) {
      this.traverseElement(child);
    }
  }

  /**
   * Check a single element for unsupported features
   * @param {Element} element - Element to check
   */
  checkElement(element) {
    if (!element || !element.tagName) return;

    const tagName = element.tagName.toLowerCase();

    // Check each category
    for (const [category, tags] of Object.entries(this.unsupportedFeatures)) {
      if (tags.includes(tagName)) {
        this.addWarning(category, tagName, element);
      }
    }

    // Check for references to gradients/patterns in fill/stroke
    const fill = element.getAttribute('fill');
    const stroke = element.getAttribute('stroke');

    if (fill && fill.includes('url(')) {
      this.addWarning('gradient-reference', 'fill with url()', element);
    }

    if (stroke && stroke.includes('url(')) {
      this.addWarning('gradient-reference', 'stroke with url()', element);
    }
  }

  /**
   * Add a warning to the detected warnings list
   * @param {string} category - Warning category
   * @param {string} feature - Unsupported feature name
   * @param {Element} element - Element containing the feature
   */
  addWarning(category, feature, element) {
    // Check if we've already warned about this type
    const existingWarning = this.detectedWarnings.find(
      w => w.category === category
    );

    if (existingWarning) {
      existingWarning.count++;
      existingWarning.elements.push({
        tagName: element.tagName,
        id: element.getAttribute('id') || undefined
      });
    } else {
      this.detectedWarnings.push({
        type: 'warning',
        category: category,
        feature: feature,
        message: this.getWarningMessage(category, feature),
        count: 1,
        elements: [{
          tagName: element.tagName,
          id: element.getAttribute('id') || undefined
        }]
      });
    }
  }

  /**
   * Get user-friendly warning message
   * @param {string} category - Warning category
   * @param {string} feature - Feature name
   * @returns {string} Warning message
   */
  getWarningMessage(category, feature) {
    const messages = {
      'gradients': `Gradients (<${feature}>) are not supported in Android Vector Drawables and will be skipped.`,
      'filters': `Filters (<${feature}>) are not supported in Android Vector Drawables and will be skipped.`,
      'text': `Text elements (<${feature}>) are not supported. Consider converting text to paths.`,
      'patterns': `Patterns (<${feature}>) are not supported in Android Vector Drawables and will be skipped.`,
      'masks': `Masks (<${feature}>) are not supported in Android Vector Drawables and will be skipped.`,
      'images': `Images (<${feature}>) cannot be embedded in Vector Drawables. Use separate image resources.`,
      'clips': `Clip paths may have limited support in Vector Drawables.`,
      'advanced': `Advanced feature <${feature}> is not supported and will be skipped.`,
      'gradient-reference': `Gradient references (url(#...)) are not supported and will be replaced with solid colors.`,
      'defs': `Definitions (<defs>) with gradients/filters are not supported and will be skipped.`,
      'parse-error': feature
    };

    return messages[category] || `Feature <${feature}> is not supported.`;
  }

  /**
   * Check if there are any critical errors
   * @returns {boolean} True if there are errors
   */
  hasErrors() {
    return this.detectedWarnings.some(w => w.type === 'error');
  }

  /**
   * Check if there are any warnings
   * @returns {boolean} True if there are warnings
   */
  hasWarnings() {
    return this.detectedWarnings.some(w => w.type === 'warning');
  }

  /**
   * Get summary of warnings
   * @returns {string} Summary text
   */
  getSummary() {
    if (this.detectedWarnings.length === 0) {
      return 'No unsupported features detected.';
    }

    const warningCount = this.detectedWarnings.filter(w => w.type === 'warning').length;
    const errorCount = this.detectedWarnings.filter(w => w.type === 'error').length;

    if (errorCount > 0) {
      return `${errorCount} error(s), ${warningCount} warning(s) found.`;
    }
    return `${warningCount} warning(s) found. Conversion will proceed with some features skipped.`;
  }

  /**
   * Get warnings as HTML for display
   * @returns {string} HTML string of warnings
   */
  getWarningsHTML() {
    if (this.detectedWarnings.length === 0) {
      return '<div class="success">No unsupported features detected. Your SVG should convert successfully!</div>';
    }

    let html = '<div class="warnings-list">';

    for (const warning of this.detectedWarnings) {
      const icon = warning.type === 'error' ? '❌' : '⚠️';
      const cssClass = warning.type === 'error' ? 'error' : 'warning';

      html += `
        <div class="warning-item ${cssClass}">
          <span class="warning-icon">${icon}</span>
          <span class="warning-message">${warning.message}</span>
          ${warning.count > 1 ? `<span class="warning-count">(${warning.count} occurrences)</span>` : ''}
        </div>
      `;
    }

    html += '</div>';
    return html;
  }
}
