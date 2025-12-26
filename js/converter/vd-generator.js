/**
 * Vector Drawable Generator - Generates Android Vector Drawable XML
 */

import { ElementMapper } from './element-mapper.js';

export class VdGenerator {
  constructor() {
    this.mapper = new ElementMapper();
  }

  /**
   * Generate Vector Drawable XML from parsed SVG data
   * @param {Object} svgData - Parsed SVG data from SvgParser
   * @returns {string} Vector Drawable XML string
   */
  generate(svgData) {
    const { viewBox, width, height, children } = svgData;

    let xml = '<?xml version="1.0" encoding="utf-8"?>\n';
    xml += '<vector xmlns:android="http://schemas.android.com/apk/res/android"\n';
    xml += `    android:width="${this.formatDimension(width)}"\n`;
    xml += `    android:height="${this.formatDimension(height)}"\n`;
    xml += `    android:viewportWidth="${viewBox.width}"\n`;
    xml += `    android:viewportHeight="${viewBox.height}">\n`;

    // Process children
    for (const child of children) {
      xml += this.processElement(child, '    ');
    }

    xml += '</vector>';

    return xml;
  }

  /**
   * Process an SVG element and convert to Vector Drawable format
   * @param {Element} element - SVG element
   * @param {string} indent - Indentation string
   * @returns {string} Vector Drawable XML fragment
   */
  processElement(element, indent = '') {
    const tagName = element.tagName.toLowerCase();
    const mapper = new ElementMapper();

    // Handle group elements
    if (tagName === 'g') {
      return this.processGroup(element, indent);
    }

    // Convert element to path
    const pathResult = mapper.convertToPath(element);
    if (!pathResult || !pathResult.pathData) {
      return ''; // Skip unsupported elements
    }

    // Build path element
    let xml = indent + '<path\n';
    xml += `${indent}    android:pathData="${this.escapeXmlAttribute(pathResult.pathData)}"\n`;

    // Get style attributes
    const attrs = this.getStyleAttributes(element);
    for (const [key, value] of Object.entries(attrs)) {
      if (value && value !== 'none') {
        const convertedValue = key.includes('Color') ? mapper.convertColor(value) : value;
        xml += `${indent}    android:${key}="${convertedValue}"\n`;
      }
    }

    xml = xml.slice(0, -1); // Remove trailing newline
    xml += '/>\n';

    return xml;
  }

  /**
   * Process a group element
   * @param {Element} group - Group element
   * @param {string} indent - Indentation string
   * @returns {string} Group XML fragment
   */
  processGroup(group, indent = '') {
    let xml = indent + '<group\n';

    // Add transform attributes if present
    const transform = group.getAttribute('transform');
    if (transform) {
      const transforms = this.parseTransform(transform);
      if (transforms.translate) {
        xml += `${indent}    android:translateX="${transforms.translate.x}"\n`;
        xml += `${indent}    android:translateY="${transforms.translate.y}"\n`;
      }
      if (transforms.rotate) {
        xml += `${indent}    android:rotation="${transforms.rotate.degrees}"\n`;
        xml += `${indent}    android:pivotX="${transforms.rotate.pivotX}"\n`;
        xml += `${indent}    android:pivotY="${transforms.rotate.pivotY}"\n`;
      }
      if (transforms.scale) {
        xml += `${indent}    android:scaleX="${transforms.scale.x}"\n`;
        xml += `${indent}    android:scaleY="${transforms.scale.y}"\n`;
      }
    }

    // Add name attribute if present
    const name = group.getAttribute('id');
    if (name) {
      xml += `${indent}    android:name="${name}"\n`;
    }

    xml = xml.slice(0, -1); // Remove trailing newline
    xml += '>\n';

    // Process children
    for (const child of group.children) {
      xml += this.processElement(child, indent + '    ');
    }

    xml += indent + '</group>\n';

    return xml;
  }

  /**
   * Get style attributes from an element
   * @param {Element} element - SVG element
   * @returns {Object} Style attributes
   */
  getStyleAttributes(element) {
    const attributes = {};

    const styleAttrs = ['fill', 'stroke', 'stroke-width', 'stroke-linecap',
                        'stroke-linejoin', 'stroke-miterlimit', 'opacity',
                        'fill-opacity', 'stroke-opacity'];

    for (const attr of styleAttrs) {
      const value = element.getAttribute(attr);
      if (value) {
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
    const transforms = {
      translate: null,
      rotate: null,
      scale: null
    };

    const translateMatch = transform.match(/translate\s*\(\s*([^,]+)\s*,?\s*([^)]*)\s*\)/);
    if (translateMatch) {
      transforms.translate = {
        x: parseFloat(translateMatch[1]) || 0,
        y: parseFloat(translateMatch[2]) || 0
      };
    }

    const rotateMatch = transform.match(/rotate\s*\(\s*([^,]+)\s*,?\s*([^)]*)\s*,?\s*([^)]*)\s*\)/);
    if (rotateMatch) {
      transforms.rotate = {
        degrees: parseFloat(rotateMatch[1]) || 0,
        pivotX: parseFloat(rotateMatch[2]) || 0,
        pivotY: parseFloat(rotateMatch[3]) || 0
      };
    }

    const scaleMatch = transform.match(/scale\s*\(\s*([^,]+)\s*,?\s*([^)]*)\s*\)/);
    if (scaleMatch) {
      transforms.scale = {
        x: parseFloat(scaleMatch[1]) || 1,
        y: parseFloat(scaleMatch[2]) || scaleMatch[1] || 1
      };
    }

    return transforms;
  }

  /**
   * Format dimension value (add 'dp' suffix if needed)
   * @param {string|number} value - Dimension value
   * @returns {string} Formatted dimension
   */
  formatDimension(value) {
    if (typeof value === 'number') {
      return `${value}dp`;
    }
    if (value.toString().match(/^\d+$/)) {
      return `${value}dp`;
    }
    if (!value.toString().match(/dp$/)) {
      return `${value}dp`;
    }
    return value;
  }

  /**
   * Escape special XML characters in attribute values
   * @param {string} value - Attribute value
   * @returns {string} Escaped value
   */
  escapeXmlAttribute(value) {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}
