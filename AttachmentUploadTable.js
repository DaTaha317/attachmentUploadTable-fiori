sap.ui.define(
  [
    "sap/ui/core/Control",
    "sap/m/Table",
    "sap/m/Column",
    "sap/m/ColumnListItem",
    "sap/m/Text",
    "sap/m/Label",
    "sap/m/Button",
    "sap/m/Link",
    "sap/m/HBox",
    "sap/m/VBox",
    "sap/m/OverflowToolbar",
    "sap/m/Title",
    "sap/m/ToolbarSpacer",
    "sap/m/MessageBox",
    "sap/m/plugins/UploadSetwithTable",
    "sap/m/upload/ActionsPlaceholder",
    "sap/m/upload/UploadItemConfiguration",
    "sap/m/upload/FilePreviewDialog",
    "sap/m/LightBox",
    "sap/m/LightBoxItem",
    "sap/ui/core/Icon",
    "sap/ui/model/json/JSONModel",
    "sap/m/library"
  ],
  function (
    Control,
    Table,
    Column,
    ColumnListItem,
    Text,
    Label,
    Button,
    Link,
    HBox,
    VBox,
    OverflowToolbar,
    Title,
    ToolbarSpacer,
    MessageBox,
    UploadSetwithTable,
    ActionsPlaceholder,
    UploadItemConfiguration,
    FilePreviewDialog,
    LightBox,
    LightBoxItem,
    Icon,
    JSONModel,
    mobileLibrary
  ) {
    "use strict";

    // Shortcut for enums
    var Sticky = mobileLibrary.Sticky;

    /**
     * Constructor for a new AttachmentUploadTable control.
     *
     * @param {string} [sId] ID for the new control, generated automatically if no ID is given
     * @param {object} [mSettings] Initial settings for the new control
     *
     * @class
     * A reusable control that provides complete attachment/document upload functionality
     * with table display, file preview, download, and removal capabilities.
     *
     * @extends sap.ui.core.Control
     * @author Ahmed Taha
     * @version 1.0.2
     *
     * @constructor
     * @public
     * @alias your.namespace.control.AttachmentUploadTable
     */
    return Control.extend("your.namespace.control.AttachmentUploadTable", {
      metadata: {
        properties: {
          /**
           * Allow multiple file selection
           */
          multiple: { type: "boolean", defaultValue: true },

          /**
           * Allow readonly mode
           */
          readonly: { type: "boolean", defaultValue: false },

          /**
           * Display download button in toolbar
           */
          showDownload: { type: "boolean", defaultValue: true },

          /**
           * Display remove button for each item
           */
          showRemove: { type: "boolean", defaultValue: true },

          /**
           * Table selection mode (None, Single, MultiSelect)
           */
          tableMode: { type: "string", defaultValue: "MultiSelect" },

          /**
           * Maximum file size in MB (0 = unlimited)
           */
          maxFileSize: { type: "int", defaultValue: 0 },

          /**
           * Transformation object for item properties
           */
          transformation: { type: "object", defaultValue: {} },

          /**
           * Title displayed in toolbar
           */
          title: { type: "string", defaultValue: "Documents" }
        },

        aggregations: {
          /**
           * Internal table aggregation (not for public use)
           */
          _table: { type: "sap.m.Table", multiple: false, visibility: "hidden" }
        },

        events: {
          /**
           * Fired when a file upload completes
           */
          uploadComplete: {
            parameters: {
              file: { type: "object" },
              base64Content: { type: "string" },
              document: { type: "object" }
            }
          },

          /**
           * Fired when a file is removed
           */
          fileRemoved: {
            parameters: {
              documentId: { type: "string" },
              fileName: { type: "string" }
            }
          },

          /**
           * Fired when table selection changes
           */
          selectionChange: {
            parameters: {
              selectedItems: { type: "array" }
            }
          },

          /**
           * Fired before upload starts (cancellable)
           */
          beforeUpload: {
            parameters: {
              file: { type: "object" }
            }
          },

          /**
           * Fired when download is requested
           */
          downloadRequested: {
            parameters: {
              selectedItems: { type: "array" }
            }
          }
        }
      },

      /**
       * Initialization hook
       * @private
       */
      init: function () {
        // Initialize internal model
        this._oModel = new JSONModel({ items: [] });

        // Initialize plugin instance reference BEFORE creating table
        this._oUploadPluginInstance = null;

        // Initialize other control references
        this._oDownloadButton = null;
        this._oUploadPlaceholder = null;
        this._oLightbox = null;

        // Create preview dialog as CONTROL dependent (not table dependent)
        // This ensures each control instance has its own isolated dialog
        this._oPreviewDialog = new FilePreviewDialog({
          showCarouselArrows: true,
          maxFileSizeforPreview: 50
        });
        this.addDependent(this._oPreviewDialog);
      },

      onBeforeRendering: function () {
        // Create internal table
        this._createTable();
      },

      /**
       * Creates the internal table with all components
       * @private
       */
      _createTable: function () {
        // Create the main table (NO ID!)
        var oTable = new Table({
          sticky: [Sticky.ColumnHeaders, Sticky.HeaderToolbar],
          width: "auto",
          mode: this.getTableMode(),
          fixedLayout: false,
          inset: true,
          autoPopinMode: true,
          hiddenInPopin: [],
          selectionChange: this._onSelectionChange.bind(this)
        });

        // Bind items
        oTable.bindItems({
          path: "internal>/items",
          templateShareable: false,
          template: this._createItemTemplate()
        });

        // Create toolbar
        oTable.setHeaderToolbar(this._createToolbar());

        // Create columns
        this._createColumns(oTable);

        // Create upload plugin (preview dialog already created in init)
        var oUploadPlugin = this._createUploadPlugin();
        oUploadPlugin.setModel(this._oModel, "internal");
        oTable.addDependent(oUploadPlugin);

        // Set internal model
        oTable.setModel(this._oModel, "internal");

        // Store as aggregation
        this.setAggregation("_table", oTable);
      },

      /**
       * Creates the toolbar
       * @private
       */
      _createToolbar: function () {
        var oToolbar = new OverflowToolbar();
        // Title with item count (NO ID!)
        var oTitle = new Title({
          text: {
            parts: [{ path: "internal>/items" }, { value: this.getTitle() }],
            formatter: function (aItems, sTitle) {
              var iCount = aItems ? aItems.length : 0;
              return sTitle + " (" + iCount + ")";
            }
          },
          level: "H2"
        });
        oToolbar.addContent(oTitle);

        // Spacer
        oToolbar.addContent(new ToolbarSpacer());

        // Optional max file size info
        var iMax = this.getMaxFileSize();
        if (iMax > 0) {
          var oSizeInfo = new sap.m.Text({
            text: this._getI18nText("attachmnetTable.maxFileSizeLabel", [iMax]),
            wrapping: true
          }).addStyleClass("sapUiTinyMarginBegin");
          oToolbar.addContent(oSizeInfo);
        }

        if (!this.getReadonly()) {
          // Upload button placeholder (NO ID! Store as instance variable)

          this._oUploadPlaceholder = new ActionsPlaceholder({
            placeholderFor: "UploadButtonPlaceholder"
          });

          oToolbar.addContent(this._oUploadPlaceholder);
        }

        // Download button (conditional, NO ID! Store as instance variable)
        if (this.getShowDownload()) {
          this._oDownloadButton = new sap.m.Button({
            icon: "sap-icon://download",
            tooltip: "Download",
            enabled: false,
            press: this._onDownloadFiles.bind(this),
            type: sap.m.ButtonType.Transparent
          });

          oToolbar.addContent(this._oDownloadButton);
        }

        return oToolbar;
      },

      /**
       * Creates table columns
       * @private
       */
      _createColumns: function (oTable) {
        // ID Column (NO ID!)
        oTable.addColumn(
          new Column({
            header: new Label({
              text: this._getI18nText("attachmnetTable.columnId")
            })
          })
        );

        // File Name Column (NO ID!)
        oTable.addColumn(
          new Column({
            importance: "High",
            header: new Label({
              text: this._getI18nText("attachmnetTable.columnFileName")
            })
          })
        );

        // File Size Column (NO ID!)
        oTable.addColumn(
          new Column({
            header: new Label({
              text: this._getI18nText("attachmnetTable.columnFileSize")
            })
          })
        );

        // Last Modified Column (NO ID!)
        oTable.addColumn(
          new Column({
            header: new Label({
              text: this._getI18nText("attachmnetTable.columnLastModified")
            })
          })
        );

        // Action Column (conditional, NO ID!)
        if (this.getShowRemove() && !this.getReadonly()) {
          oTable.addColumn(
            new Column({
              importance: "High"
            })
          );
        }
      },

      /**
       * Creates the item template for table rows
       * @private
       */
      _createItemTemplate: function () {
        var aCells = [];

        // ID Cell
        aCells.push(
          new Text({
            text: "{internal>id}"
          })
        );

        // File Name Cell with icon and link
        var oIcon = new Icon({
          src: {
            parts: ["internal>mediaType", "internal>fileName"],
            formatter: this._getIconSrc.bind(this)
          }
        });
        oIcon.addStyleClass("sapMUSTItemImage");
        oIcon.addStyleClass("sapMUSTItemIcon");

        var oFileNameVBox = new VBox({
          justifyContent: "Center",
          items: [
            new Link({
              text: "{internal>fileName}",
              wrapping: true,
              press: this._openPreview.bind(this)
            })
          ]
        });
        oFileNameVBox.addStyleClass("sapUiTinyMargin");
        oFileNameVBox.addStyleClass("sapUiSmallMarginBegin");

        var oFileNameBox = new HBox({
          items: [oIcon, oFileNameVBox]
        });
        aCells.push(oFileNameBox);

        // File Size Cell
        aCells.push(
          new Text({
            text: {
              parts: ["internal>fileSize"],
              formatter: this._getFileSizeWithUnits.bind(this)
            }
          })
        );

        // Last Modified Cell
        var oLastModifiedText = new Text({
          text: "{internal>lastmodified}"
        });
        oLastModifiedText.addStyleClass("sapUiTinyMarginTop");

        var oLastModifiedBox = new VBox({
          items: [oLastModifiedText]
        });
        aCells.push(oLastModifiedBox);

        // Remove Button Cell (conditional)
        if (this.getShowRemove()) {
          var oRemoveButton = new Button({
            type: "Transparent",
            icon: "sap-icon://decline",
            press: this._onRemoveHandler.bind(this)
          });
          oRemoveButton.addStyleClass("sapUiTinyMarginBegin");
          aCells.push(oRemoveButton);
        }

        // Create list item
        return new ColumnListItem({
          cells: aCells
        });
      },

      /**
       * Creates the upload plugin
       * @private
       */
      _createUploadPlugin: function () {
        // NO ID! Pass object references instead of ID strings
        var oPlugin = new UploadSetwithTable({
          multiple: this.getMultiple(),
          maxFileSize: this.getMaxFileSize(),
          actions: this._oUploadPlaceholder, // Pass object reference
          previewDialog: this._oPreviewDialog, // Pass object reference
          beforeUploadStarts: this._onBeforeUploadStarts.bind(this),
          uploadCompleted: this._onUploadCompleted.bind(this),
          onActivated: this._onPluginActivated.bind(this)
        });

        // Configure row configuration
        oPlugin.setRowConfiguration(
          new UploadItemConfiguration({
            fileNamePath: "fileName",
            mediaTypePath: "mediaType",
            urlPath: "url",
            previewablePath: "previewable",
            fileSizePath: "fileSize",
            isTrustedSourcePath: "trustedSource"
          })
        );

        oPlugin
          .getDefaultFileUploader()
          .setButtonText(this._getI18nText("attachmnetTable.uploadButton"));

        return oPlugin;
      },

      /**
       * Plugin activated event handler
       * @private
       */
      _onPluginActivated: function (oEvent) {
        this._oUploadPluginInstance = oEvent.getParameter("oPlugin");
      },

      /**
       * Before upload starts event handler
       * @private
       */
      _onBeforeUploadStarts: function (oEvent) {
        var oItem = oEvent.getParameter("item");
        var oFile = oItem.getFileObject();
        var that = this;

        // Fire beforeUpload event (cancellable)
        this.fireBeforeUpload({ file: oFile });

        // Convert file to base64 and add to model
        this._fileToBase64(oFile).then(function (sBase64) {
          var oDocument = that._addDocument(oFile, sBase64);

          // Fire uploadComplete event
          that.fireUploadComplete({
            file: oFile,
            base64Content: sBase64,
            document: oDocument
          });
        });
      },

      /**
       * Upload completed event handler
       * @private
       */
      _onUploadCompleted: function (oEvent) {
        // Placeholder for additional upload completion logic
      },

      /**
       * Selection change event handler
       * @private
       */
      _onSelectionChange: function (oEvent) {
        var oTable = oEvent.getSource();
        var aSelectedContexts = oTable.getSelectedContexts("internal");
        var aSelectedItems = aSelectedContexts.map(function (oContext) {
          return oContext.getObject();
        });

        // Enable/disable download button using instance variable
        if (this._oDownloadButton) {
          this._oDownloadButton.setEnabled(aSelectedItems.length > 0);
        }

        // Fire selectionChange event
        this.fireSelectionChange({ selectedItems: aSelectedItems });
      },

      /**
       * Download files event handler
       * Downloads files directly without using plugin to avoid multi-instance issues
       * @private
       */
      _onDownloadFiles: function (oEvent) {
        var oTable = this.getAggregation("_table");
        var aContexts = oTable.getSelectedContexts("internal");

        if (aContexts && aContexts.length) {
          var that = this;
          aContexts.forEach(function (oContext) {
            var oData = oContext.getObject();
            that._downloadFile(oData);
          });

          // Fire downloadRequested event
          var aSelectedItems = aContexts.map(function (oContext) {
            return oContext.getObject();
          });
          this.fireDownloadRequested({ selectedItems: aSelectedItems });
        }
      },

      /**
       * Download a single file programmatically
       * @private
       */
      _downloadFile: function (oFileData) {
        // Create a temporary anchor element to trigger download
        var oLink = document.createElement("a");
        oLink.href = oFileData.url;
        oLink.download = oFileData.fileName;
        oLink.style.display = "none";

        // Append to body, click, and remove
        document.body.appendChild(oLink);
        oLink.click();
        document.body.removeChild(oLink);
      },

      /**
       * Remove handler event
       * @private
       */
      _onRemoveHandler: function (oEvent) {
        var oSource = oEvent.getSource();
        var oContext = oSource.getBindingContext("internal");
        this._removeItem(oContext);
      },

      /**
       * Remove item with confirmation
       * @private
       */
      _removeItem: function (oContext) {
        var that = this;
        var oTable = this.getAggregation("_table");
        var oFileData = oContext.getObject();

        MessageBox.warning(
          that._getI18nText("attachmnetTable.removeConfirmText", [
            oFileData.fileName
          ]),
          {
            icon: MessageBox.Icon.WARNING,
            actions: [
              that._getI18nText("attachmnetTable.removeButton"),
              MessageBox.Action.CANCEL
            ],
            emphasizedAction: that._getI18nText("attachmnetTable.removeButton"),
            styleClass: "sapMUSTRemovePopoverContainer",
            initialFocus: MessageBox.Action.CANCEL,
            onClose: function (sAction) {
              if (
                sAction !== that._getI18nText("attachmnetTable.removeButton")
              ) {
                return;
              }

              var sPath = oContext.getPath();
              var sIndex = sPath.split("/")[2];

              if (sIndex !== undefined) {
                var aData = that._oModel.getProperty("/items");
                var oRemovedItem = aData[sIndex];

                // Revoke blob URL
                if (oRemovedItem.url) {
                  URL.revokeObjectURL(oRemovedItem.url);
                }

                // Remove from array
                aData.splice(sIndex, 1);

                // Renumber items
                that._renumberItems();

                // Refresh model
                that._oModel.refresh(true);

                // Clear selection
                if (oTable && oTable.removeSelections) {
                  oTable.removeSelections();
                }

                // Fire fileRemoved event
                that.fireFileRemoved({
                  documentId: oRemovedItem.id,
                  fileName: oRemovedItem.fileName
                });
              }
            }
          }
        );
      },

      /**
       * Open preview dialog
       * Uses Lightbox for images and opens other files in new tab
       * This approach avoids the multi-instance dialog association issue
       * @private
       */
      _openPreview: function (oEvent) {
        var oSource = oEvent.getSource();
        var oBindingContext = oSource.getBindingContext("internal");

        if (!oBindingContext) {
          return;
        }

        var oData = oBindingContext.getObject();

        // For images, use Lightbox for better UX
        if (oData.mediaType && oData.mediaType.startsWith("image/")) {
          if (!this._oLightbox) {
            this._oLightbox = new LightBox();
            this.addDependent(this._oLightbox);
          }

          this._oLightbox.destroyImageContent();
          this._oLightbox.addImageContent(
            new LightBoxItem({
              imageSrc: oData.url,
              title: oData.fileName
            })
          );
          this._oLightbox.open();
        }
        // For PDFs and other files, open in new tab
        else {
          window.open(oData.url, "_blank");
        }
      },

      /**
       * Get icon for file type
       * @private
       */
      _getIconSrc: function (sMediaType, sFileName) {
        return UploadSetwithTable.getIconForFileType(sMediaType, sFileName);
      },

      /**
       * Get file size with units
       * @private
       */
      _getFileSizeWithUnits: function (iFileSize) {
        return UploadSetwithTable.getFileSizeWithUnits(iFileSize);
      },

      /**
       * Convert file to base64
       * @private
       */
      _fileToBase64: function (oFile) {
        return new Promise(function (resolve, reject) {
          var oReader = new FileReader();
          oReader.onload = function (e) {
            var sBase64 = e.target.result.split(",")[1]; // remove "data:...;base64,"
            resolve(sBase64);
          };
          oReader.onerror = reject;
          oReader.readAsDataURL(oFile);
        });
      },

      /**
       * Add document to internal model
       * @private
       */
      _addDocument: function (oFile, sBase64Content) {
        var aItems = this._oModel.getProperty("/items");

        var oNew = {
          fileName: oFile.name,
          mediaType: oFile.type || "application/octet-stream",
          url: URL.createObjectURL(oFile),
          fileSize: oFile.size,
          lastmodified: new Date().toLocaleString(),
          fileContent: sBase64Content || ""
        };

        aItems.push(oNew);
        this._renumberItems();
        this._oModel.refresh(true);

        return oNew;
      },

      /**
       * Renumber items after add/remove
       * @private
       */
      _renumberItems: function () {
        var aItems = this._oModel.getProperty("/items") || [];
        aItems.forEach(function (item, i) {
          item.id = (i + 1).toString();
        });
        this._oModel.setProperty("/items", aItems);
      },

      // ========== PUBLIC API METHODS ==========

      /**
       * Returns all documents as an array
       * @public
       * @returns {Array} Array of document objects
       */
      getDocuments: function () {
        return this._oModel.getProperty("/items") || [];
      },

      /**
       * Adds a document programmatically
       * @public
       * @param {File} oFile - File object to add
       * @param {string} [sBase64] - Optional base64 content
       * @returns {Promise} Promise that resolves with the document object
       */
      addDocument: function (oFile, sBase64) {
        var that = this;

        if (sBase64) {
          return Promise.resolve(this._addDocument(oFile, sBase64));
        } else {
          return this._fileToBase64(oFile).then(function (sBase64Content) {
            return that._addDocument(oFile, sBase64Content);
          });
        }
      },

      /**
       * Removes a document by ID
       * @public
       * @param {string} sId - Document ID to remove
       * @returns {boolean} True if removed, false if not found
       */
      removeDocument: function (sId) {
        var aItems = this._oModel.getProperty("/items");
        var iIndex = aItems.findIndex(function (item) {
          return item.id === sId;
        });

        if (iIndex > -1) {
          // Revoke blob URL
          if (aItems[iIndex].url) {
            URL.revokeObjectURL(aItems[iIndex].url);
          }

          var oRemovedItem = aItems[iIndex];
          aItems.splice(iIndex, 1);
          this._renumberItems();

          // Fire fileRemoved event
          this.fireFileRemoved({
            documentId: oRemovedItem.id,
            fileName: oRemovedItem.fileName
          });

          return true;
        }

        return false;
      },

      /**
       * Removes all documents
       * @public
       */
      clearAll: function () {
        var aItems = this._oModel.getProperty("/items");

        // Revoke all blob URLs
        aItems.forEach(function (item) {
          if (item.url) {
            URL.revokeObjectURL(item.url);
          }
        });

        // Clear array
        this._oModel.setProperty("/items", []);
      },

      /**
       * Returns selected documents
       * @public
       * @returns {Array} Array of selected document objects
       */
      getSelectedDocuments: function () {
        var oTable = this.getAggregation("_table");
        var aContexts = oTable.getSelectedContexts("internal");

        return aContexts.map(function (oContext) {
          return oContext.getObject();
        });
      },

      /**
       * Downloads selected files
       * @public
       */
      downloadSelected: function () {
        this._onDownloadFiles();
      },

      /**
       * Gets the internal model for binding to external models
       * @public
       * @returns {sap.ui.model.json.JSONModel} The internal JSON model
       */
      getInternalModel: function () {
        return this._oModel;
      },

      /**
       * Gets the model data as plain JSON object
       * @public
       * @returns {object} The model data object with items array
       */
      getModelData: function () {
        const aModelData = this._oModel.getData().items;
        const transConfig = this.getTransformation();

        if (transConfig && Object.keys(transConfig).length > 0) {
          return this._transformItemsArray(aModelData, transConfig);
        }

        return aModelData;
      },

      /**
       * Sets the model data from an external source
       * @public
       * @param {object} aData - Data array
       */
      setModelData: function (aData) {
        if (!aData || !Array.isArray(aData)) {
          return;
        }

        // Apply reverse transformation if configured
        const transConfig = this.getTransformation();
        if (transConfig && Object.keys(transConfig).length > 0) {
          aData = this._reverseTransformItemsArray(aData, transConfig);
        }

        // 1. Revoke every existing blob URL (old data)
        var aOldItems = this._oModel.getProperty("/items") || [];
        aOldItems.forEach(function (oItem) {
          if (oItem.url) {
            URL.revokeObjectURL(oItem.url);
          }
        });

        // 2. Helper: base64 → Blob → objectURL
        var fnCreateBlobUrl = function (sBase64, sMime) {
          try {
            // base64 → binary string
            var sBinary = atob(sBase64);
            var iLen = sBinary.length;
            var aBytes = new Uint8Array(iLen);
            for (var i = 0; i < iLen; i++) {
              aBytes[i] = sBinary.charCodeAt(i);
            }
            var oBlob = new Blob([aBytes], {
              type: sMime || "application/octet-stream"
            });
            return URL.createObjectURL(oBlob);
          } catch (e) {
            console.error("Failed to create blob for base64", e);
            return "";
          }
        };

        // 3. Clone the incoming items and enrich them
        var aNewItems = aData.map(function (oItem) {
          // keep everything the caller gave us
          var oCopy = Object.assign({}, oItem);

          // regenerate the URL only when fileContent exists
          if (oCopy.fileContent) {
            oCopy.url = fnCreateBlobUrl(
              oCopy.fileContent,
              oCopy.mediaType || oCopy.mimeType
            );
          } else {
            // fallback – maybe a URL was already supplied
            oCopy.url = oCopy.url || "";
          }

          // optional: clean up the huge base64 string after the blob is ready
          // delete oCopy.fileContent;

          return oCopy;
        });

        // 4. Write the new array into the internal model
        this._oModel.setProperty("/items", aNewItems);

        // 5. Renumber + refresh UI
        this._renumberItems();
        this._oModel.refresh(true);
      },

      /**
       * Get i18n text safely with fallback
       * @private
       */
      _getI18nText: function (sKey, aParams) {
        var oBundle = this.getModel("i18n")?.getResourceBundle();
        if (oBundle) {
          return oBundle.getText(sKey, aParams);
        }
        // Fallback: return key (useful in dev) or hardcoded English
        return sKey;
      },

      /**
       * Transforms an array of items by renaming or removing properties based on a configuration object.
       *
       * @private
       * @param {Object[]} aItems - Array of item objects to transform
       * @param {Object} mConfig - Configuration map where key is original property name,
       *                           value is new name (string) or null to remove
       * @returns {Object[]} New array with transformed items
       * @example
       * const config = { "fileName": "name", "mediaType": null };
       * const result = this._transformItemsArray(items, config);
       */
      _transformItemsArray: function (aItems, mConfig) {
        return (aItems || []).map((oItem) => {
          const oNewItem = {};

          for (const [sKey, vValue] of Object.entries(oItem || {})) {
            if (sKey in mConfig) {
              const sNewKey = mConfig[sKey];
              if (sNewKey === null || sNewKey === undefined) {
                continue; // remove property
              }
              oNewItem[sNewKey] = vValue;
            } else {
              oNewItem[sKey] = vValue; // keep unchanged
            }
          }

          return oNewItem;
        });
      },

      /**
       * Reverses the transformation on an array of items using the same configuration.
       * Restores original property names. Removed properties are not re-added.
       *
       * @private
       * @param {Object[]} aTransformedItems - Array of transformed items
       * @param {Object} mConfig - Same configuration object used for forward transform
       * @returns {Object[]} New array with original property names restored
       */
      _reverseTransformItemsArray: function (aTransformedItems, mConfig) {
        // Build reverse mapping: newKey -> originalKey
        const mReverseMap = {};
        const aRemovedKeys = new Set();

        for (const [sOriginalKey, vNewKey] of Object.entries(mConfig || {})) {
          if (vNewKey === null || vNewKey === undefined) {
            aRemovedKeys.add(sOriginalKey);
          } else {
            mReverseMap[vNewKey] = sOriginalKey;
          }
        }

        return (aTransformedItems || []).map((oItem) => {
          const oOriginalItem = {};

          for (const [sCurrentKey, vValue] of Object.entries(oItem || {})) {
            if (sCurrentKey in mReverseMap) {
              oOriginalItem[mReverseMap[sCurrentKey]] = vValue;
            } else {
              oOriginalItem[sCurrentKey] = vValue;
            }
          }

          return oOriginalItem;
        });
      },
      /**
       * Renderer function
       * @private
       */
      renderer: function (oRm, oControl) {
        var oTable = oControl.getAggregation("_table");

        oRm.openStart("div", oControl);
        oRm.class("sapUiAttachmentUploadTable");
        oRm.openEnd();

        if (oTable) {
          oRm.renderControl(oTable);
        }

        oRm.close("div");
      },

      /**
       * Cleanup on destroy
       * @private
       */
      exit: function () {
        // Revoke all blob URLs
        if (this._oModel) {
          var aItems = this._oModel.getProperty("/items") || [];
          aItems.forEach(function (item) {
            if (item.url) {
              URL.revokeObjectURL(item.url);
            }
          });
        }

        // Cleanup model
        if (this._oModel) {
          this._oModel.destroy();
          this._oModel = null;
        }

        // Cleanup references
        this._oUploadPluginInstance = null;
        this._oDownloadButton = null;
        this._oUploadPlaceholder = null;
        this._oPreviewDialog = null;
      }
    });
  }
);
