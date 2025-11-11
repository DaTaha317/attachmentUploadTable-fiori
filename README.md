# AttachmentUploadTable Control

A reusable SAPUI5 custom control that provides complete attachment/document upload functionality with table display, file preview, download, and removal capabilities.

## Table of Contents

- [Features](#features)
- [Installation](#installation)
- [Basic Usage](#basic-usage)
  - [Define in View (XML)](#1-define-in-view-xml)
  - [Controller Implementation](#2-controller-implementation)
- [Properties](#properties)
- [Events](#events)
  - [uploadComplete](#uploadcomplete)
  - [fileRemoved](#fileremoved)
  - [selectionChange](#selectionchange)
  - [beforeUpload](#beforeupload)
  - [downloadRequested](#downloadrequested)
- [Public Methods](#public-methods)
  - [getDocuments()](#getdocuments)
  - [addDocument()](#adddocumentofile-sbase64)
  - [removeDocument()](#removedocumentsid)
  - [clearAll()](#clearall)
  - [getSelectedDocuments()](#getselecteddocuments)
  - [downloadSelected()](#downloadselected)
  - [getInternalModel()](#getinternalmodel)
  - [getModelData()](#getmodeldata)
  - [setModelData()](#setmodeldatadata)
- [Advanced Features](#advanced-features)
  - [Data Transformation](#data-transformation)
  - [Readonly Mode](#readonly-mode)
  - [File Size Limit](#file-size-limit)
  - [Custom Table Selection](#custom-table-selection)
- [i18n Configuration](#i18n-configuration)
  - [English](#english-i18nproperties)
  - [Arabic](#arabic-i18n_arproperties)
- [Complete Example](#complete-example)
- [Browser Support](#browser-support)
- [Dependencies](#dependencies)
- [Known Limitations](#known-limitations)
- [License](#license)
- [Author](#author)
- [Version](#version)
- [Contributing](#contributing)
- [Support](#support)

## Features

- 📤 **File Upload** - Multiple or single file selection with drag & drop support
- 📊 **Table Display** - Responsive table with file details (ID, name, size, last modified)
- 👁️ **Preview** - Image preview with Lightbox, PDF and other files open in new tab
- ⬇️ **Download** - Download selected files individually or in bulk
- 🗑️ **Remove** - Delete files with confirmation dialog
- 🔒 **Readonly Mode** - Display-only mode for viewing attachments
- 🔄 **Data Transformation** - Map property names for external data sources
- 🎨 **Customizable** - Configurable properties for various use cases
- 📦 **Self-Contained** - Internal JSON model with data binding
- 🌍 **i18n Support** - Full internationalization support (English & Arabic included)

## Installation

1. Copy the control file to your project:

```
your-app/
  └── control/
      └── AttachmentUploadTable.js
```

2. Add i18n translations to your resource files (see [i18n Configuration](#i18n-configuration))

## Basic Usage

### 1. Define in View (XML)

```xml
<mvc:View
    xmlns:mvc="sap.ui.core.mvc"
    xmlns:custom="your.namespace.control">

    <custom:AttachmentUploadTable
        id="attachmentTable"
        title="Project Documents"
        multiple="true"
        showDownload="true"
        showRemove="true"
        maxFileSize="10"
        uploadComplete=".onUploadComplete"
        fileRemoved=".onFileRemoved"
        selectionChange=".onSelectionChange" />
</mvc:View>
```

### 2. Controller Implementation

```javascript
sap.ui.define(["sap/ui/core/mvc/Controller"], function (Controller) {
  "use strict";

  return Controller.extend("your.namespace.controller.Main", {
    onUploadComplete: function (oEvent) {
      const oFile = oEvent.getParameter("file");
      const sBase64 = oEvent.getParameter("base64Content");
      const oDocument = oEvent.getParameter("document");

      console.log("Uploaded:", oFile.name);
      // Send to backend, etc.
    },

    onFileRemoved: function (oEvent) {
      const sDocId = oEvent.getParameter("documentId");
      const sFileName = oEvent.getParameter("fileName");

      console.log("Removed:", sFileName);
    },

    onSelectionChange: function (oEvent) {
      const aSelected = oEvent.getParameter("selectedItems");
      console.log("Selected files:", aSelected.length);
    },

    // Get all documents
    onGetDocuments: function () {
      const oControl = this.byId("attachmentTable");
      const aDocuments = oControl.getDocuments();

      console.log("Total documents:", aDocuments);
    },

    // Load documents from backend
    onLoadDocuments: function () {
      const oControl = this.byId("attachmentTable");

      // Example: Load from backend
      const aBackendData = [
        {
          id: "1",
          fileName: "document.pdf",
          mediaType: "application/pdf",
          fileSize: 1024000,
          lastmodified: "2025-11-11 10:30",
          fileContent: "base64EncodedString..."
        }
      ];

      oControl.setModelData(aBackendData);
    }
  });
});
```

## Properties

| Property         | Type    | Default         | Description                                           |
| ---------------- | ------- | --------------- | ----------------------------------------------------- |
| `multiple`       | boolean | `true`          | Allow multiple file selection                         |
| `readonly`       | boolean | `false`         | Display-only mode (no upload/remove)                  |
| `showDownload`   | boolean | `true`          | Show download button in toolbar                       |
| `showRemove`     | boolean | `true`          | Show remove button for each item                      |
| `tableMode`      | string  | `"MultiSelect"` | Table selection mode: `None`, `Single`, `MultiSelect` |
| `maxFileSize`    | int     | `0`             | Maximum file size in MB (0 = unlimited)               |
| `transformation` | object  | `{}`            | Property name mapping configuration                   |
| `title`          | string  | `"Documents"`   | Title displayed in toolbar                            |

## Events

### uploadComplete

Fired when a file upload completes.

**Parameters:**

- `file` (object) - The File object
- `base64Content` (string) - Base64 encoded file content
- `document` (object) - The created document object (uses **original** property names)

```javascript
onUploadComplete: function(oEvent) {
    const oFile = oEvent.getParameter("file");
    const sBase64 = oEvent.getParameter("base64Content");
    const oDoc = oEvent.getParameter("document");

    // Note: oDoc uses original property names (fileName, mediaType, etc.)
    console.log(oDoc.fileName); // ✅ Works
}
```

### fileRemoved

Fired when a file is removed.

**Parameters:**

- `documentId` (string) - The document ID
- `fileName` (string) - The file name

```javascript
onFileRemoved: function(oEvent) {
    const sId = oEvent.getParameter("documentId");
    const sName = oEvent.getParameter("fileName");
}
```

### selectionChange

Fired when table selection changes.

**Parameters:**

- `selectedItems` (array) - Array of selected document objects (uses **original** property names)

```javascript
onSelectionChange: function(oEvent) {
    const aItems = oEvent.getParameter("selectedItems");
    // Note: aItems use original property names
}
```

### beforeUpload

Fired before upload starts (cancellable).

**Parameters:**

- `file` (object) - The File object about to be uploaded

```javascript
onBeforeUpload: function(oEvent) {
    const oFile = oEvent.getParameter("file");
    // Validate file, show message, etc.
}
```

### downloadRequested

Fired when download is requested.

**Parameters:**

- `selectedItems` (array) - Array of items being downloaded (uses **original** property names)

```javascript
onDownloadRequested: function(oEvent) {
    const aItems = oEvent.getParameter("selectedItems");
}
```

## Public Methods

### getDocuments()

Returns all documents as an array with **original** property names.

```javascript
const aDocuments = oControl.getDocuments();
```

**Returns:** `Array<object>` - Array of document objects

**Document Structure:**

```javascript
{
    id: "1",
    fileName: "document.pdf",
    mediaType: "application/pdf",
    fileSize: 1024000,
    lastmodified: "2025-11-11 10:30",
    url: "blob:...",
    fileContent: "base64String..."
}
```

### addDocument(oFile, sBase64)

Adds a document programmatically.

```javascript
const oFile = new File(["content"], "test.txt", { type: "text/plain" });
oControl.addDocument(oFile).then(function (oDoc) {
  console.log("Added:", oDoc);
});
```

**Parameters:**

- `oFile` (File) - File object to add
- `sBase64` (string) - Optional base64 content (if already encoded)

**Returns:** `Promise<object>` - Promise resolving to document object

### removeDocument(sId)

Removes a document by ID.

```javascript
const bRemoved = oControl.removeDocument("1");
```

**Parameters:**

- `sId` (string) - Document ID to remove

**Returns:** `boolean` - True if removed, false if not found

### clearAll()

Removes all documents.

```javascript
oControl.clearAll();
```

### getSelectedDocuments()

Returns selected documents with **original** property names.

```javascript
const aSelected = oControl.getSelectedDocuments();
```

**Returns:** `Array<object>` - Array of selected document objects

### downloadSelected()

Downloads selected files.

```javascript
oControl.downloadSelected();
```

### getInternalModel()

Gets the internal JSON model (uses **original** property names).

```javascript
const oModel = oControl.getInternalModel();
// Bind to external control
oOtherControl.setModel(oModel, "attachments");
```

**Returns:** `sap.ui.model.json.JSONModel` - The internal model

### getModelData()

Gets the model data as plain JSON object. **Applies transformation** if configured.

```javascript
const aData = oControl.getModelData();
// Returns transformed data if transformation is configured
// Send to backend
```

**Returns:** `Array<object>` - The items array (transformed if transformation configured)

### setModelData(aData)

Sets the model data from an external source. **Applies reverse transformation** if configured.

```javascript
// Load from backend
const aBackendData = [
  {
    id: "1",
    fileName: "report.pdf",
    mediaType: "application/pdf",
    fileSize: 2048000,
    lastmodified: "2025-11-10 14:20",
    fileContent: "JVBERi0xLjQK..." // base64
  }
];

oControl.setModelData(aBackendData);
```

**Parameters:**

- `aData` (Array) - Array of document objects (will be reverse-transformed if transformation configured)

## Advanced Features

### Data Transformation

Transform property names when getting/setting data to match external data structures.

```javascript
// In view
<custom:AttachmentUploadTable
  id="attachmentTable"
  transformation="{
        fileName: 'name',
        mediaType: 'mimeType',
        fileContent: 'content',
        url: null
    }"
/>
```

```javascript
// In controller
const oControl = this.byId("attachmentTable");

// Internal structure (ALWAYS uses original property names):
// { fileName: "doc.pdf", mediaType: "application/pdf", ... }

// getModelData() returns transformed structure:
// { name: "doc.pdf", mimeType: "application/pdf", ... }
// (url property removed)

const aTransformed = oControl.getModelData();
// Send to backend with expected property names
```

**Transformation Rules:**

- `"oldName": "newName"` - Rename property
- `"oldName": null` - Remove property from output
- Unlisted properties remain unchanged
- Transformation is bidirectional (applies to both get and set)

**⚠️ Important: Transformation Scope**

The transformation **ONLY applies** to data passed through `getModelData()` and `setModelData()`. The control's internal model and event parameters **always use the original property names**.

```javascript
// ❌ WRONG: Event parameters are NOT transformed
onUploadComplete: function(oEvent) {
    const oDoc = oEvent.getParameter("document");
    console.log(oDoc.name); // undefined! Property is still "fileName"
    console.log(oDoc.fileName); // ✅ Works - original property name
}

// ✅ CORRECT: Get transformed data from control
onUploadComplete: function(oEvent) {
    const oControl = oEvent.getSource();
    const aTransformed = oControl.getModelData();
    const oDoc = aTransformed[aTransformed.length - 1]; // Last uploaded
    console.log(oDoc.name); // ✅ Works - transformed property name
}
```

**When to use transformation:**

- ✅ Backend integration with different property names
- ✅ Exporting/importing data to external systems
- ✅ Adapting to existing data structures

**When NOT to use transformation:**

- ❌ Internal event handling (use original property names)
- ❌ Direct model binding (internal model uses original names)
- ❌ `getDocuments()`, `getSelectedDocuments()` methods (return untransformed data)

### Readonly Mode

Display attachments without upload/remove capabilities.

```xml
<custom:AttachmentUploadTable
    readonly="true"
    showDownload="true" />
```

### File Size Limit

Set maximum file size in MB.

```xml
<custom:AttachmentUploadTable
    maxFileSize="10" />
```

### Custom Table Selection

Control selection behavior.

```xml
<!-- No selection -->
<custom:AttachmentUploadTable tableMode="None" />

<!-- Single selection -->
<custom:AttachmentUploadTable tableMode="Single" />

<!-- Multi selection (default) -->
<custom:AttachmentUploadTable tableMode="MultiSelect" />
```

## i18n Configuration

Add these keys to your `i18n.properties` file:

### English (i18n.properties)

```properties
attachmnetTable.columnId=ID
attachmnetTable.columnFileName=File Name
attachmnetTable.columnFileSize=File Size
attachmnetTable.columnLastModified=Last Modified
attachmnetTable.maxFileSizeLabel=Max Size: {0} MB
attachmnetTable.upload=Upload
attachmnetTable.removeConfirmText=Are you sure you want to remove the document {0}?
attachmnetTable.removeButton=Remove
attachmnetTable.uploadButton=Upload
```

### Arabic (i18n_ar.properties)

```properties
attachmnetTable.columnId=رقم
attachmnetTable.columnFileName=اسم الملف
attachmnetTable.columnFileSize=حجم الملف
attachmnetTable.columnLastModified=آخر تعديل
attachmnetTable.maxFileSizeLabel=الحجم الأقصى: {0} ميجابايت
attachmnetTable.upload=رفع
attachmnetTable.removeConfirmText=هل أنت متأكد من رغبتك في إزالة المستند {0}؟
attachmnetTable.removeButton=إزالة
attachmnetTable.uploadButton=رفع
```

## Complete Example

```xml
<!-- View.view.xml -->
<mvc:View
    xmlns:mvc="sap.ui.core.mvc"
    xmlns="sap.m"
    xmlns:custom="your.namespace.control"
    controllerName="your.namespace.controller.Main">

    <Page title="Document Management">
        <content>
            <custom:AttachmentUploadTable
                id="attachmentTable"
                title="Project Attachments"
                multiple="true"
                showDownload="true"
                showRemove="true"
                tableMode="MultiSelect"
                maxFileSize="25"
                transformation="{
                    fileName: 'name',
                    fileContent: 'data'
                }"
                uploadComplete=".onUploadComplete"
                fileRemoved=".onFileRemoved"
                selectionChange=".onSelectionChange" />

            <Toolbar>
                <Button text="Load from Backend" press=".onLoad" />
                <Button text="Save to Backend" press=".onSave" />
                <Button text="Clear All" press=".onClearAll" />
            </Toolbar>
        </content>
    </Page>
</mvc:View>
```

```javascript
// Controller.controller.js
sap.ui.define(
  ["sap/ui/core/mvc/Controller", "sap/m/MessageToast"],
  function (Controller, MessageToast) {
    "use strict";

    return Controller.extend("your.namespace.controller.Main", {
      onUploadComplete: function (oEvent) {
        const oFile = oEvent.getParameter("file");
        const oControl = oEvent.getSource();

        MessageToast.show(`Uploaded: ${oFile.name}`);

        // To get transformed data:
        const aTransformed = oControl.getModelData();
        const oLastDoc = aTransformed[aTransformed.length - 1];
        console.log("Transformed document:", oLastDoc);
      },

      onFileRemoved: function (oEvent) {
        const sFileName = oEvent.getParameter("fileName");
        MessageToast.show(`Removed: ${sFileName}`);
      },

      onSelectionChange: function (oEvent) {
        const aItems = oEvent.getParameter("selectedItems");
        MessageToast.show(`Selected: ${aItems.length} file(s)`);
      },

      onLoad: function () {
        const oControl = this.byId("attachmentTable");

        // Simulate backend call with transformed property names
        const aData = [
          {
            id: "1",
            name: "Report.pdf", // Transformed from "fileName"
            mimeType: "application/pdf", // Original is "mediaType"
            fileSize: 2048000,
            lastmodified: "2025-11-10",
            data: "JVBERi0xLjQKJeLjz9MK..." // Transformed from "fileContent"
          }
        ];

        // setModelData will reverse-transform back to internal structure
        oControl.setModelData(aData);
        MessageToast.show("Documents loaded");
      },

      onSave: function () {
        const oControl = this.byId("attachmentTable");

        // getModelData returns transformed data for backend
        const aData = oControl.getModelData();

        // Send to backend
        console.log("Saving:", aData);
        MessageToast.show(`Saving ${aData.length} document(s)`);

        // Example: OData V4
        // this.getModel().bindList("/Attachments").create(aData);
      },

      onClearAll: function () {
        const oControl = this.byId("attachmentTable");
        oControl.clearAll();
        MessageToast.show("All documents cleared");
      }
    });
  }
);
```

## Browser Support

- Modern browsers with FileReader API support
- Blob URL support required for preview functionality
- HTML5 File API required for drag & drop

## Dependencies

- SAPUI5 version 1.84 or higher
- `sap.m` library
- `sap.ui.core` library

## Known Limitations

- Maximum file size depends on browser memory
- Large base64 strings may impact performance
- Preview dialog works best with images and PDFs
- Blob URLs are memory-resident until page refresh or explicit cleanup
- Transformation only applies to `getModelData()` and `setModelData()` methods

## Author

Ahmed Taha

## Version

1.0.2

## Support

For issues and questions, please open an issue on GitHub.
