/**
 * SVG Parser - Parses SVG strings and extracts data for conversion
 */

export class SvgParser {
  /**
   * Parse SVG string to extract data
   * @param {string} svgString - The SVG content as string
   * @returns {Object} Parsed SVG data
   */
  parse(svgString) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgString, 'image/svg+xml');

    // Check for parsing errors
    const parserError = doc.querySelector('parsererror');
    if (parserError) {
      throw new Error('Invalid SVG: Unable to parse XML');
    }

    const svgElement = doc.querySelector('svg');
    if (!svgElement) {
      throw new Error('Invalid SVG: No root <svg> element found');
    }

    return this.extractSvgData(svgElement);
  }

  /**
   * Extract data from SVG element
   * @param {Element} svgElement - The root SVG element
   * @returns {Object} Extracted SVG data
   */
  extractSvgData(svgElement) {
    // Get viewBox
    const viewBox = svgElement.getAttribute('viewBox');
    let viewport = { width: 24, height: 24 };

    if (viewBox) {
      const parts = viewBox.split(/\s+/).filter(v => v);
      if (parts.length === 4) {
        viewport = {
          x: parseFloat(parts[0]) || 0,
          y: parseFloat(parts[1]) || 0,
          width: parseFloat(parts[2]) || 24,
          height: parseFloat(parts[3]) || 24
        };
      }
    }

    // Get width and height attributes
    let width = svgElement.getAttribute('width');
    let height = svgElement.getAttribute('height');

    // If no explicit width/height, derive from viewBox
    if (!width && viewport.width) {
      width = viewport.width.toString();
    }
    if (!height && viewport.height) {
      height = viewport.height.toString();
    }

    // Remove 'px' suffix if present
    if (width) width = width.replace(/px$/, '');
    if (height) height = height.replace(/px$/, '');

    return {
      viewBox: viewport,
      width: width || '24',
      height: height || '24',
      children: Array.from(svgElement.children)
    };
  }

  /**
   * Get element style attributes
   * @param {Element} element - SVG element
   * @returns {Object} Style attributes
   */
  getStyleAttributes(element) {
    const attributes = {};

    // Direct attributes
    const styleAttrs = ['fill', 'stroke', 'stroke-width', 'stroke-linecap',
                        'stroke-linejoin', 'stroke-miterlimit', 'opacity', 'fill-opacity', 'stroke-opacity'];

    for (const attr of styleAttrs) {
      const value = element.getAttribute(attr);
      if (value) {
        // Convert SVG attribute name to Vector Drawable format
        const vdAttr = this.convertAttributeName(attr);
        attributes[vdAttr] = value;
      }
    }

    // Check inline style
    const style = element.getAttribute('style');
    if (style) {
      const stylePairs = style.split(';').filter(s => s.trim());
      for (const pair of stylePairs) {
        const [key, value] = pair.split(':').map(s => s.trim());
        if (key && value) {
          const vdAttr = this.convertAttributeName(key);
          attributes[vdAttr] = value;
        }
      }
    }

    return attributes;
  }

  /**
   * Convert SVG attribute name to Vector Drawable format
   * @param {string} attr - SVG attribute name
   * @returns {string} Vector Drawable attribute name
   */
  convertAttributeName(attr) {
    const mapping = {
      'fill': 'fillColor',
      'stroke': 'strokeColor',
      'stroke-width': 'strokeWidth',
      'stroke-linecap': 'strokeLineCap',
      'stroke-linejoin': 'strokeLineJoin',
      'stroke-miterlimit': 'strokeMiterLimit',
      'opacity': 'alpha',
      'fill-opacity': 'fillAlpha',
      'stroke-opacity': 'strokeAlpha'
    };

    return mapping[attr] || attr;
  }

  /**
   * Parse transform attribute
   * @param {string} transform - Transform string
   * @returns {Object} Parsed transform
   */
  parseTransform(transform) {
    if (!transform) return null;

    const transforms = {
      translate: null,
      rotate: null,
      scale: null
    };

    // Parse translate(a, b)
    const translateMatch = transform.match(/translate\s*\(\s*([^,]+)\s*,?\s*([^)]*)\s*\)/);
    if (translateMatch) {
      transforms.translate = {
        x: parseFloat(translateMatch[1]) || 0,
        y: parseFloat(translateMatch[2]) || 0
      };
    }

    // Parse rotate(deg, cx, cy)
    const rotateMatch = transform.match(/rotate\s*\(\s*([^,]+)\s*,?\s*([^)]*)\s*,?\s*([^)]*)\s*\)/);
    if (rotateMatch) {
      transforms.rotate = {
        degrees: parseFloat(rotateMatch[1]) || 0,
        pivotX: parseFloat(rotateMatch[2]) || 0,
        pivotY: parseFloat(rotateMatch[3]) || 0
      };
    }

    // Parse scale(a, b)
    const scaleMatch = transform.match(/scale\s*\(\s*([^,]+)\s*,?\s*([^)]*)\s*\)/);
    if (scaleMatch) {
      transforms.scale = {
        x: parseFloat(scaleMatch[1]) || 1,
        y: parseFloat(scaleMatch[2]) || scaleMatch[1] || 1
      };
    }

    return transforms;
  }
}
