/**
 * Element Mapper - Maps SVG elements to Vector Drawable elements
 */

export class ElementMapper {
  /**
   * Convert SVG element to Vector Drawable path data
   * @param {Element} element - SVG element
   * @returns {Object} Mapped element with pathData and attributes
   */
  convertToPath(element) {
    const tagName = element.tagName.toLowerCase();

    switch (tagName) {
      case 'path':
        return {
          pathData: element.getAttribute('d') || '',
          type: 'path'
        };
      case 'rect':
        return this.rectToPath(element);
      case 'circle':
        return this.circleToPath(element);
      case 'ellipse':
        return this.ellipseToPath(element);
      case 'line':
        return this.lineToPath(element);
      case 'polyline':
        return this.polylineToPath(element);
      case 'polygon':
        return this.polygonToPath(element);
      case 'g':
        return this.convertGroup(element);
      default:
        return null;
    }
  }

  /**
   * Convert rectangle to path
   * @param {Element} rect - Rectangle element
   * @returns {Object} Path data
   */
  rectToPath(rect) {
    const x = parseFloat(rect.getAttribute('x')) || 0;
    const y = parseFloat(rect.getAttribute('y')) || 0;
    const width = parseFloat(rect.getAttribute('width')) || 0;
    const height = parseFloat(rect.getAttribute('height')) || 0;
    const rx = parseFloat(rect.getAttribute('rx')) || 0;
    const ry = parseFloat(rect.getAttribute('ry')) || rx;

    let pathData;

    if (rx === 0 && ry === 0) {
      // Simple rectangle
      pathData = `M${x},${y} h${width} v${height} h-${width} Z`;
    } else {
      // Rounded rectangle
      pathData = this.roundedRectToPath(x, y, width, height, rx, ry);
    }

    return {
      pathData,
      type: 'rect'
    };
  }

  /**
   * Generate rounded rectangle path
   * @param {number} x - X coordinate
   * @param {number} y - Y coordinate
   * @param {number} w - Width
   * @param {number} h - Height
   * @param {number} rx - X radius
   * @param {number} ry - Y radius
   * @returns {string} Path data
   */
  roundedRectToPath(x, y, w, h, rx, ry) {
    // Ensure radii don't exceed half the size
    rx = Math.min(rx, w / 2);
    ry = Math.min(ry, h / 2);

    // Start at top-left corner (after corner radius)
    let path = `M${x + rx},${y} `;
    // Top edge
    path += `h${w - 2 * rx} `;
    // Top-right corner
    path += `a${rx},${ry} 0 0 1 ${rx},${ry} `;
    // Right edge
    path += `v${h - 2 * ry} `;
    // Bottom-right corner
    path += `a${rx},${ry} 0 0 1 -${rx},${ry} `;
    // Bottom edge
    path += `h-${w - 2 * rx} `;
    // Bottom-left corner
    path += `a${rx},${ry} 0 0 1 -${rx},-${ry} `;
    // Left edge
    path += `v-${h - 2 * ry} `;
    // Top-left corner
    path += `a${rx},${ry} 0 0 1 ${rx},-${ry} `;
    path += 'Z';

    return path;
  }

  /**
   * Convert circle to path
   * @param {Element} circle - Circle element
   * @returns {Object} Path data
   */
  circleToPath(circle) {
    const cx = parseFloat(circle.getAttribute('cx')) || 0;
    const cy = parseFloat(circle.getAttribute('cy')) || 0;
    const r = parseFloat(circle.getAttribute('r')) || 0;

    // Convert circle to path using arc commands
    const pathData = `M${cx - r},${cy} a${r},${r} 0 1 0 ${2 * r},0 a${r},${r} 0 1 0 -${2 * r},0 Z`;

    return {
      pathData,
      type: 'circle'
    };
  }

  /**
   * Convert ellipse to path
   * @param {Element} ellipse - Ellipse element
   * @returns {Object} Path data
   */
  ellipseToPath(ellipse) {
    const cx = parseFloat(ellipse.getAttribute('cx')) || 0;
    const cy = parseFloat(ellipse.getAttribute('cy')) || 0;
    const rx = parseFloat(ellipse.getAttribute('rx')) || 0;
    const ry = parseFloat(ellipse.getAttribute('ry')) || 0;

    // Convert ellipse to path using arc commands
    const pathData = `M${cx - rx},${cy} a${rx},${ry} 0 1 0 ${2 * rx},0 a${rx},${ry} 0 1 0 -${2 * rx},0 Z`;

    return {
      pathData,
      type: 'ellipse'
    };
  }

  /**
   * Convert line to path
   * @param {Element} line - Line element
   * @returns {Object} Path data
   */
  lineToPath(line) {
    const x1 = parseFloat(line.getAttribute('x1')) || 0;
    const y1 = parseFloat(line.getAttribute('y1')) || 0;
    const x2 = parseFloat(line.getAttribute('x2')) || 0;
    const y2 = parseFloat(line.getAttribute('y2')) || 0;

    const pathData = `M${x1},${y1} L${x2},${y2}`;

    return {
      pathData,
      type: 'line'
    };
  }

  /**
   * Convert polyline to path
   * @param {Element} polyline - Polyline element
   * @returns {Object} Path data
   */
  polylineToPath(polyline) {
    const points = polyline.getAttribute('points');
    if (!points) {
      return { pathData: '', type: 'polyline' };
    }

    const coords = points.trim().split(/[\s,]+/);
    let pathData = `M${coords[0]},${coords[1]}`;

    for (let i = 2; i < coords.length; i += 2) {
      pathData += ` L${coords[i]},${coords[i + 1]}`;
    }

    return {
      pathData,
      type: 'polyline'
    };
  }

  /**
   * Convert polygon to path
   * @param {Element} polygon - Polygon element
   * @returns {Object} Path data
   */
  polygonToPath(polygon) {
    const polylineResult = this.polylineToPath(polygon);
    polylineResult.pathData += ' Z';
    polylineResult.type = 'polygon';
    return polylineResult;
  }

  /**
   * Convert group element
   * @param {Element} group - Group element
   * @returns {Object} Group data with children
   */
  convertGroup(group) {
    const name = group.getAttribute('id') || undefined;
    const transform = group.getAttribute('transform');

    return {
      type: 'group',
      name,
      transform,
      children: Array.from(group.children)
    };
  }

  /**
   * Convert color format to Vector Drawable compatible format
   * @param {string} color - Color value
   * @returns {string} Converted color
   */
  convertColor(color) {
    if (!color) return null;

    // Handle named colors
    const colorMap = {
      'black': '#000000',
      'white': '#FFFFFF',
      'red': '#FF0000',
      'green': '#008000',
      'blue': '#0000FF',
      'yellow': '#FFFF00',
      'cyan': '#00FFFF',
      'magenta': '#FF00FF',
      'gray': '#808080',
      'grey': '#808080',
      'transparent': '#00000000'
    };

    const lowerColor = color.toLowerCase();
    if (colorMap[lowerColor]) {
      return colorMap[lowerColor];
    }

    // Handle rgb() format
    const rgbMatch = color.match(/rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/);
    if (rgbMatch) {
      const r = parseInt(rgbMatch[1]).toString(16).padStart(2, '0');
      const g = parseInt(rgbMatch[2]).toString(16).padStart(2, '0');
      const b = parseInt(rgbMatch[3]).toString(16).padStart(2, '0');
      return `#${r}${g}${b}`;
    }

    // Handle rgba() format
    const rgbaMatch = color.match(/rgba\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/);
    if (rgbaMatch) {
      const r = parseInt(rgbaMatch[1]).toString(16).padStart(2, '0');
      const g = parseInt(rgbaMatch[2]).toString(16).padStart(2, '0');
      const b = parseInt(rgbaMatch[3]).toString(16).padStart(2, '0');
      const a = Math.round(parseFloat(rgbaMatch[4]) * 255).toString(16).padStart(2, '0');
      return `#${a}${r}${g}${b}`;
    }

    // Return as-is if already hex or other format
    return color;
  }
}
