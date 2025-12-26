# SVG to Android Vector Drawable Converter

A client-side web application that converts SVG files and code to Android Vector Drawable XML format. Built with pure HTML, CSS, and JavaScript.

## Features

- **Drag & Drop Upload** - Simply drag SVG files onto the drop zone
- **Code Input/Output** - Paste SVG code directly or copy the generated XML
- **Batch Conversion** - Convert multiple SVG files at once and download as ZIP
- **Unsupported Feature Detection** - Get warned about SVG features that Vector Drawables don't support
- **Client-Side Only** - All conversion happens in your browser, no data is sent to any server

## Supported SVG Elements

| SVG Element | Support Status |
|-------------|----------------|
| `<path>` | ✅ Fully supported |
| `<rect>` | ✅ Converted to path |
| `<circle>` | ✅ Converted to path |
| `<ellipse>` | ✅ Converted to path |
| `<line>` | ✅ Converted to path |
| `<polygon>` | ✅ Converted to path |
| `<polyline>` | ✅ Converted to path |
| `<g>` (groups) | ✅ Limited support |
| Gradients | ❌ Not supported (will show warning) |
| Filters | ❌ Not supported (will show warning) |
| Text | ❌ Not supported (will show warning) |

## Vector Drawable XML Format

The converter generates Android Vector Drawable XML with this structure:

```xml
<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:pathData="M12,2L2,7L2,17L12,22L22,17L22,7Z"
        android:fillColor="#FF0000"/>
</vector>
```

## Limitations

Android Vector Drawables have several limitations compared to SVG:

- No gradients (linear, radial, or sweep)
- No filters (blur, shadows, etc.)
- No text elements
- Limited pattern and mask support
- No embedded images

For these features, consider using PNG files or more complex drawable resources.
