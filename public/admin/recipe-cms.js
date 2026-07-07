(function waitForDecap(attempt) {
  var h = window.h;
  var createClass = window.createClass;
  var CMS = window.CMS;

  if (!h || !createClass || !CMS) {
    if (attempt < 50) {
      return setTimeout(function () {
        waitForDecap(attempt + 1);
      }, 100);
    }
    console.error("Decap CMS globals (h, createClass, CMS) are unavailable.");
    return;
  }

  (function () {
  function fetchFixedUnits() {
    return fetch("/api/units")
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        return data.fixedUnits || [];
      })
      .catch(function () {
        return [];
      });
  }

  var QUICK_PICK_UNITS = ["tsp", "tbsp", "cup", "g", "oz", "ml"];

  function fieldLabel(text) {
    return h("span", { className: "recipe-field-label" }, text);
  }

  function toPlainValue(value) {
    if (value == null) return value;
    if (typeof value.toJS === "function") {
      return value.toJS();
    }
    return value;
  }

  function toPlainArray(value) {
    var plain = toPlainValue(value);
    return Array.isArray(plain) ? plain : [];
  }

  function parseNotesMarkdown(markdown) {
    var trimmed = (markdown || "").trim();
    if (!trimmed) return [];

    return trimmed.split(/\n\n+/).map(function (chunk) {
      var lines = chunk.split("\n");
      var firstLine = lines[0] || "";

      if (/^###\s+/.test(firstLine) && lines.length === 1) {
        return { type: "section", text: firstLine.replace(/^###\s+/, "") };
      }

      if (/^##\s+/.test(firstLine) && lines.length === 1) {
        return { type: "header", text: firstLine.replace(/^##\s+/, "") };
      }

      return { type: "paragraph", text: chunk };
    });
  }

  function serializeNotesMarkdown(blocks) {
    return blocks
      .filter(function (block) {
        return block.text && block.text.trim();
      })
      .map(function (block) {
        if (block.type === "header") return "## " + block.text.trim();
        if (block.type === "section") return "### " + block.text.trim();
        return block.text.trim();
      })
      .join("\n\n")
      .trim();
  }

  var RecipeUnitControl = createClass({
    getInitialState: function () {
      return { fixedUnits: [], loading: true };
    },
    componentDidMount: function () {
      var self = this;
      fetchFixedUnits().then(function (fixedUnits) {
        self.setState({ fixedUnits: fixedUnits, loading: false });
      });
    },
    render: function () {
      var value = this.props.value || "";
      var fixedUnits = this.state.fixedUnits;
      var self = this;
      var listId = "recipe-unit-list-" + self.props.forID;
      var quickPicks = QUICK_PICK_UNITS.filter(function (unit) {
        return fixedUnits.length === 0 || fixedUnits.indexOf(unit) !== -1;
      });

      return h(
        "div",
        null,
        h("input", {
          type: "text",
          list: listId,
          className: "recipe-input",
          id: self.props.forID,
          value: value,
          placeholder: "tsp, cup, g...",
          onChange: function (event) {
            self.props.onChange(event.target.value);
          },
          onBlur: function (event) {
            self.props.onChange(event.target.value.trim().toLowerCase());
          },
        }),
        h(
          "datalist",
          { id: listId },
          fixedUnits.map(function (unit) {
            return h("option", { key: unit, value: unit });
          })
        ),
        quickPicks.length
          ? h(
              "div",
              { className: "recipe-unit-chips" },
              quickPicks.map(function (unit) {
                var selected = value.trim().toLowerCase() === unit;
                return h(
                  "button",
                  {
                    key: unit,
                    type: "button",
                    className:
                      "recipe-unit-chip" + (selected ? " is-selected" : ""),
                    onClick: function () {
                      self.props.onChange(unit);
                    },
                  },
                  unit
                );
              })
            )
          : null
      );
    },
  });

  function removeActions(onRemove) {
    return h(
      "div",
      { className: "recipe-list-actions" },
      h(
        "button",
        {
          type: "button",
          className: "recipe-list-remove",
          onClick: onRemove,
        },
        "Remove"
      )
    );
  }

  function unitChips(value, fixedUnits, onSelect) {
    var quickPicks = QUICK_PICK_UNITS.filter(function (unit) {
      return fixedUnits.length === 0 || fixedUnits.indexOf(unit) !== -1;
    });

    if (!quickPicks.length) return null;

    return h(
      "div",
      { className: "recipe-unit-chips" },
      quickPicks.map(function (unit) {
        var selected = value.trim().toLowerCase() === unit;
        return h(
          "button",
          {
            key: unit,
            type: "button",
            className: "recipe-unit-chip" + (selected ? " is-selected" : ""),
            onClick: function () {
              onSelect(unit);
            },
          },
          unit
        );
      })
    );
  }

  var RecipeIngredientControl = createClass({
    getInitialState: function () {
      return { fixedUnits: [] };
    },
    componentDidMount: function () {
      var self = this;
      fetchFixedUnits().then(function (fixedUnits) {
        self.setState({ fixedUnits: fixedUnits });
      });
    },
    render: function () {
      var self = this;
      var value = toPlainValue(this.props.value) || {
        amount: "",
        unit: "",
        item: "",
      };
      var fixedUnits = this.state.fixedUnits;
      var listId = "recipe-ingredient-unit-" + this.props.forID;
      var unitValue = value.unit || "";

      function update(patch) {
        self.props.onChange(Object.assign({}, value, patch));
      }

      return h(
        "div",
        { className: "recipe-row-card" },
        h(
          "div",
          { className: "recipe-ingredient-grid" },
          h(
            "div",
            null,
            fieldLabel("Amount"),
            h("input", {
              className: "recipe-input",
              value: value.amount || "",
              placeholder: "2",
              onChange: function (event) {
                update({ amount: event.target.value });
              },
            })
          ),
          h(
            "div",
            null,
            fieldLabel("Unit"),
            h("input", {
              type: "text",
              list: listId,
              className: "recipe-input",
              value: unitValue,
              placeholder: "tsp, cup, g...",
              onChange: function (event) {
                update({ unit: event.target.value });
              },
              onBlur: function (event) {
                update({ unit: event.target.value.trim().toLowerCase() });
              },
            }),
            h(
              "datalist",
              { id: listId },
              fixedUnits.map(function (unit) {
                return h("option", { key: unit, value: unit });
              })
            ),
            unitChips(unitValue, fixedUnits, function (unit) {
              update({ unit: unit });
            })
          ),
          h(
            "div",
            null,
            fieldLabel("Ingredient"),
            h("input", {
              className: "recipe-input",
              value: value.item || "",
              placeholder: "unsalted butter",
              onChange: function (event) {
                update({ item: event.target.value });
              },
            })
          )
        )
      );
    },
  });

  var RecipeSectionControl = createClass({
    render: function () {
      var self = this;
      var value = this.props.value || {};
      var label = value.label || "";

      return h(
        "div",
        { className: "recipe-section-row" },
        h(
          "div",
          { className: "recipe-section-divider" },
          h("span", { className: "recipe-section-line", "aria-hidden": true }),
          h("input", {
            className: "recipe-section-input",
            value: label,
            placeholder: "Section name",
            onChange: function (event) {
              self.props.onChange({
                type: "section",
                label: event.target.value,
              });
            },
          }),
          h("span", { className: "recipe-section-line", "aria-hidden": true })
        )
      );
    },
  });

  var RecipeStepControl = createClass({
    render: function () {
      var self = this;
      var raw = this.props.value;
      var text =
        typeof raw === "string"
          ? raw
          : raw && (raw.text || raw.step)
            ? raw.text || raw.step
            : "";

      var stepNumber = this.props.stepNumber || 1;

      return h(
        "div",
        { className: "recipe-row-card" },
        h(
          "span",
          { className: "recipe-step-label" },
          "Step " + stepNumber
        ),
        h("textarea", {
          className: "recipe-textarea",
          value: text,
          placeholder: "Describe what happens in this step...",
          onChange: function (event) {
            self.props.onChange(event.target.value);
          },
        })
      );
    },
  });

  var RecipeNotesControl = createClass({
    getInitialState: function () {
      return {
        blocks: parseNotesMarkdown(this.props.value || ""),
      };
    },
    componentDidUpdate: function (prevProps) {
      if (
        prevProps.value !== this.props.value &&
        this.props.value !== serializeNotesMarkdown(this.state.blocks)
      ) {
        this.setState({ blocks: parseNotesMarkdown(this.props.value || "") });
      }
    },
    updateBlocks: function (blocks) {
      this.setState({ blocks: blocks });
      this.props.onChange(serializeNotesMarkdown(blocks));
    },
    render: function () {
      var self = this;
      var blocks = this.state.blocks;

      function updateBlock(index, nextBlock) {
        var next = blocks.slice();
        next[index] = nextBlock;
        self.updateBlocks(next);
      }

      function addBlock(block) {
        self.updateBlocks(blocks.concat([block]));
      }

      function removeBlock(index) {
        self.updateBlocks(
          blocks.filter(function (_, blockIndex) {
            return blockIndex !== index;
          })
        );
      }

      return h(
        "div",
        { className: "recipe-notes-editor", "data-recipe-list": "notes" },
        blocks.length === 0
          ? h(
              "p",
              { className: "recipe-notes-empty" },
              "No notes yet. Use the + button to add one."
            )
          : blocks.map(function (block, index) {
              if (block.type === "header") {
                return h(
                  "div",
                  { key: index, className: "recipe-notes-block" },
                  h("input", {
                    className: "recipe-header-input",
                    value: block.text,
                    placeholder: "Section title",
                    onChange: function (event) {
                      updateBlock(index, {
                        type: "header",
                        text: event.target.value,
                      });
                    },
                  }),
                  removeActions(function () {
                    removeBlock(index);
                  })
                );
              }

              if (block.type === "section") {
                return h(
                  "div",
                  {
                    key: index,
                    className: "recipe-notes-block recipe-section-row",
                  },
                  h(
                    "div",
                    { className: "recipe-section-divider" },
                    h("span", {
                      className: "recipe-section-line",
                      "aria-hidden": true,
                    }),
                    h("input", {
                      className: "recipe-section-input",
                      value: block.text,
                      placeholder: "Section name",
                      onChange: function (event) {
                        updateBlock(index, {
                          type: "section",
                          text: event.target.value,
                        });
                      },
                    }),
                    h("span", {
                      className: "recipe-section-line",
                      "aria-hidden": true,
                    })
                  ),
                  removeActions(function () {
                    removeBlock(index);
                  })
                );
              }

              return h(
                "div",
                { key: index, className: "recipe-notes-block recipe-row-card" },
                h("textarea", {
                  className: "recipe-textarea",
                  value: block.text,
                  placeholder: "Share tips, substitutions, or context...",
                  onChange: function (event) {
                    updateBlock(index, {
                      type: "paragraph",
                      text: event.target.value,
                    });
                  },
                }),
                removeActions(function () {
                  removeBlock(index);
                })
              );
            }),
        h(
          "div",
          { className: "recipe-notes-toolbar" },
          h(
            "button",
            {
              type: "button",
              className: "recipe-notes-btn",
              "data-add": "paragraph",
              onClick: function () {
                addBlock({ type: "paragraph", text: "" });
              },
            },
            "+ Paragraph"
          ),
          h(
            "button",
            {
              type: "button",
              className: "recipe-notes-btn",
              "data-add": "header",
              onClick: function () {
                addBlock({ type: "header", text: "" });
              },
            },
            "+ Header"
          ),
          h(
            "button",
            {
              type: "button",
              className: "recipe-notes-btn",
              "data-add": "section",
              onClick: function () {
                addBlock({ type: "section", text: "" });
              },
            },
            "+ Section"
          )
        )
      );
    },
  });

  function parseRecipeTime(value) {
    var normalized = (value || "").trim().toLowerCase();
    if (!normalized) return { hours: "", minutes: "" };

    var hourMatch = normalized.match(
      /(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/
    );
    var minMatch = normalized.match(
      /(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b/
    );
    var hours = hourMatch ? parseFloat(hourMatch[1]) : 0;
    var minutes = minMatch ? parseFloat(minMatch[1]) : 0;

    if (!hourMatch && !minMatch) {
      var onlyNumber = normalized.match(/^(\d+(?:\.\d+)?)$/);
      if (onlyNumber) return { hours: "", minutes: onlyNumber[1] };
      return { hours: "", minutes: "" };
    }

    return {
      hours: hours > 0 ? String(hours) : "",
      minutes: minutes > 0 ? String(minutes) : "",
    };
  }

  function formatRecipeTime(parts) {
    var hours = parseFloat(parts.hours);
    var minutes = parseFloat(parts.minutes);
    var hasHours = parts.hours && !isNaN(hours) && hours > 0;
    var hasMinutes = parts.minutes && !isNaN(minutes) && minutes > 0;

    if (hasHours && hasMinutes) return hours + " hr " + minutes + " min";
    if (hasHours) return hours + " hr";
    if (hasMinutes) return minutes + " min";
    return "";
  }

  var RecipeTimeControl = createClass({
    render: function () {
      var self = this;
      var parts = parseRecipeTime(this.props.value || "");

      function update(patch) {
        var next = { hours: parts.hours, minutes: parts.minutes };
        for (var key in patch) next[key] = patch[key];
        self.props.onChange(formatRecipeTime(next));
      }

      return h(
        "div",
        { className: "recipe-time-row" },
        h("input", {
          type: "number",
          min: 0,
          className: "recipe-input recipe-time-input",
          id: self.props.forID,
          value: parts.hours,
          placeholder: "0",
          onChange: function (event) {
            update({ hours: event.target.value });
          },
        }),
        h("span", { className: "recipe-time-suffix" }, "hr"),
        h("input", {
          type: "number",
          min: 0,
          max: 59,
          className: "recipe-input recipe-time-input",
          value: parts.minutes,
          placeholder: "0",
          onChange: function (event) {
            update({ minutes: event.target.value });
          },
        }),
        h("span", { className: "recipe-time-suffix" }, "min")
      );
    },
  });

  function isIngredientSectionItem(item) {
    return (
      item &&
      typeof item === "object" &&
      (item.type === "section" || item.type === "subheader")
    );
  }

  function normalizeIngredientItem(item) {
    item = toPlainValue(item);

    if (isIngredientSectionItem(item)) {
      return { type: "section", label: item.label || "" };
    }

    if (item && typeof item === "object") {
      return {
        amount: String(item.amount || ""),
        unit: String(item.unit || ""),
        item: String(item.item || ""),
      };
    }

    return { amount: "", unit: "", item: "" };
  }

  function isStepSectionItem(item) {
    return (
      item &&
      typeof item === "object" &&
      (item.type === "section" || item.type === "subheader")
    );
  }

  function normalizeStepItem(item) {
    item = toPlainValue(item);

    if (typeof item === "string") {
      return item;
    }

    if (isStepSectionItem(item)) {
      return { type: "section", label: item.label || "" };
    }

    if (item && typeof item === "object") {
      return String(item.text || item.step || "");
    }

    return "";
  }

  function getStepDisplayNumber(items, index) {
    var number = 0;
    for (var i = 0; i <= index; i++) {
      if (!isStepSectionItem(items[i])) number += 1;
    }
    return number;
  }

  function moveListItem(items, fromIndex, toIndex) {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= items.length ||
      toIndex >= items.length
    ) {
      return items;
    }

    var next = items.slice();
    var moved = next.splice(fromIndex, 1)[0];
    next.splice(toIndex, 0, moved);
    return next;
  }

  function sortableListInitialState() {
    return { dragIndex: null, dragOverIndex: null };
  }

  function wrapSortableListRow(self, index, items, updateItems, content, onRemove) {
    var dragging = self.state.dragIndex === index;
    var dragOver = self.state.dragOverIndex === index;

    return h(
      "div",
      {
        key: "sortable-" + index,
        className:
          "recipe-list-item recipe-sortable-item" +
          (dragging ? " is-dragging" : "") +
          (dragOver ? " is-drag-over" : ""),
        onDragOver: function (event) {
          event.preventDefault();
          event.dataTransfer.dropEffect = "move";
          if (self.state.dragOverIndex !== index) {
            self.setState({ dragOverIndex: index });
          }
        },
        onDragLeave: function (event) {
          var row = event.currentTarget;
          if (!row.contains(event.relatedTarget)) {
            self.setState({ dragOverIndex: null });
          }
        },
        onDrop: function (event) {
          event.preventDefault();
          var fromIndex = self.state.dragIndex;
          var raw = event.dataTransfer.getData("text/plain");
          if (raw !== "") {
            var parsed = parseInt(raw, 10);
            if (!isNaN(parsed)) fromIndex = parsed;
          }
          if (fromIndex !== null && fromIndex !== index) {
            updateItems(moveListItem(items, fromIndex, index));
          }
          self.setState({ dragIndex: null, dragOverIndex: null });
        },
      },
      h(
        "button",
        {
          type: "button",
          className: "recipe-drag-handle",
          draggable: true,
          "aria-label": "Drag to reorder",
          onDragStart: function (event) {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", String(index));
            self.setState({ dragIndex: index, dragOverIndex: null });
          },
          onDragEnd: function () {
            self.setState({ dragIndex: null, dragOverIndex: null });
          },
        },
        "⋮⋮"
      ),
      h("div", { className: "recipe-sortable-content" }, content),
      removeActions(onRemove)
    );
  }

  var RecipeIngredientsListControl = createClass({
    getInitialState: sortableListInitialState,
    render: function () {
      var self = this;
      var items = toPlainArray(this.props.value).map(normalizeIngredientItem);

      function updateItems(next) {
        self.props.onChange(next);
      }

      function updateAt(index, value) {
        var next = items.slice();
        next[index] = value;
        updateItems(next);
      }

      function removeAt(index) {
        updateItems(
          items.filter(function (_, itemIndex) {
            return itemIndex !== index;
          })
        );
      }

      return h(
        "div",
        {
          className: "recipe-list-editor",
          "data-recipe-list": "ingredients",
        },
        items.length === 0
          ? h(
              "p",
              { className: "recipe-notes-empty" },
              "No ingredients yet. Use the + button to add one."
            )
          : items.map(function (item, index) {
              if (isIngredientSectionItem(item)) {
                return wrapSortableListRow(
                  self,
                  index,
                  items,
                  updateItems,
                  h(RecipeSectionControl, {
                    value: item,
                    forID: self.props.forID + "-ing-" + index,
                    onChange: function (value) {
                      updateAt(index, value);
                    },
                  }),
                  function () {
                    removeAt(index);
                  }
                );
              }

              return wrapSortableListRow(
                self,
                index,
                items,
                updateItems,
                h(RecipeIngredientControl, {
                  value: item,
                  forID: self.props.forID + "-ing-" + index,
                  onChange: function (value) {
                    updateAt(index, value);
                  },
                }),
                function () {
                  removeAt(index);
                }
              );
            }),
        h(
          "div",
          { className: "recipe-notes-toolbar" },
          h(
            "button",
            {
              type: "button",
              className: "recipe-notes-btn",
              "data-add": "ingredient",
              onClick: function () {
                updateItems(
                  items.concat([{ amount: "", unit: "", item: "" }])
                );
              },
            },
            "+ Ingredient"
          ),
          h(
            "button",
            {
              type: "button",
              className: "recipe-notes-btn",
              "data-add": "section",
              onClick: function () {
                updateItems(items.concat([{ type: "section", label: "" }]));
              },
            },
            "+ Section"
          )
        )
      );
    },
  });

  var RecipeStepsListControl = createClass({
    getInitialState: sortableListInitialState,
    render: function () {
      var self = this;
      var items = toPlainArray(this.props.value).map(normalizeStepItem);

      function updateItems(next) {
        self.props.onChange(next);
      }

      function updateAt(index, value) {
        var next = items.slice();
        next[index] = value;
        updateItems(next);
      }

      function removeAt(index) {
        updateItems(
          items.filter(function (_, itemIndex) {
            return itemIndex !== index;
          })
        );
      }

      return h(
        "div",
        { className: "recipe-list-editor", "data-recipe-list": "steps" },
        items.length === 0
          ? h(
              "p",
              { className: "recipe-notes-empty" },
              "No steps yet. Use the + button to add one."
            )
          : items.map(function (item, index) {
              if (isStepSectionItem(item)) {
                return wrapSortableListRow(
                  self,
                  index,
                  items,
                  updateItems,
                  h(RecipeSectionControl, {
                    value: item,
                    forID: self.props.forID + "-step-" + index,
                    onChange: function (value) {
                      updateAt(index, value);
                    },
                  }),
                  function () {
                    removeAt(index);
                  }
                );
              }

              return wrapSortableListRow(
                self,
                index,
                items,
                updateItems,
                h(RecipeStepControl, {
                  value: item,
                  stepNumber: getStepDisplayNumber(items, index),
                  forID: self.props.forID + "-step-" + index,
                  onChange: function (value) {
                    updateAt(index, value);
                  },
                }),
                function () {
                  removeAt(index);
                }
              );
            }),
        h(
          "div",
          { className: "recipe-notes-toolbar" },
          h(
            "button",
            {
              type: "button",
              className: "recipe-notes-btn",
              "data-add": "step",
              onClick: function () {
                updateItems(items.concat([""]));
              },
            },
            "+ Step"
          ),
          h(
            "button",
            {
              type: "button",
              className: "recipe-notes-btn",
              "data-add": "section",
              onClick: function () {
                updateItems(items.concat([{ type: "section", label: "" }]));
              },
            },
            "+ Section"
          )
        )
      );
    },
  });

  function getCollectionField(fieldName) {
    if (!CMS.store) return null;

    var state = CMS.store.getState();
    var collectionName = state.entryDraft.getIn(["entry", "collection"]);
    if (!collectionName) return null;

    var collection = state.collections.find(function (item) {
      return item.get("name") === collectionName;
    });
    if (!collection) return null;

    var fields = collection.get("fields");
    if (!fields || !fields.find) return null;

    return (
      fields.find(function (field) {
        return field.get("name") === fieldName;
      }) || null
    );
  }

  function setDraftField(fieldName, value) {
    var field = getCollectionField(fieldName);
    if (!field || !CMS.store) return false;

    CMS.store.dispatch({
      type: "DRAFT_CHANGE_FIELD",
      payload: {
        field: field,
        value: value,
        metadata: {},
        entries: [],
      },
    });
    return true;
  }

  var RecipeHeroImageControl = createClass({
    getInitialState: function () {
      return { uploading: false, uploadError: "", uploadMessage: "" };
    },
    getEntrySlug: function () {
      var entry = this.props.entry;
      return entry && entry.getIn ? entry.getIn(["data", "slug"]) || "" : "";
    },
    handleFileSelect: function (event) {
      var self = this;
      var file = event.target.files && event.target.files[0];
      event.target.value = "";

      if (!file) return;

      if (!file.type.match(/^image\/(jpeg|png|webp)$/)) {
        self.setState({
          uploadError: "Please choose a JPEG, PNG, or WebP image.",
          uploadMessage: "",
        });
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        self.setState({
          uploadError: "Image must be 5 MB or smaller.",
          uploadMessage: "",
        });
        return;
      }

      self.setState({ uploading: true, uploadError: "", uploadMessage: "" });

      var body = new FormData();
      body.append("file", file);
      var slug = self.getEntrySlug();
      if (slug) body.append("slug", slug);

      fetch("/api/recipes/upload-cover", {
        method: "POST",
        body: body,
      })
        .then(function (response) {
          return response.json().then(function (data) {
            return { ok: response.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok || !result.data.image) {
            throw new Error(result.data.error || "Could not upload the image.");
          }

          self.props.onChange(result.data.image);
          self.setState({
            uploading: false,
            uploadMessage: "Photo uploaded.",
            uploadError: "",
          });
        })
        .catch(function (error) {
          self.setState({
            uploading: false,
            uploadError:
              (error && error.message) || "Could not upload the image.",
            uploadMessage: "",
          });
        });
    },
    render: function () {
      var self = this;
      var value = this.props.value || "";

      return h(
        "div",
        { className: "recipe-hero-image" },
        h("input", {
          type: "text",
          className: "recipe-input",
          id: self.props.forID,
          value: value,
          placeholder: "/images/recipes/photo.jpg or https://...",
          onChange: function (event) {
            self.props.onChange(event.target.value);
          },
        }),
        h(
          "div",
          { className: "recipe-hero-image-actions" },
          h(
            "label",
            { className: "recipe-tiktok-cover-btn recipe-file-upload-btn" },
            self.state.uploading ? "Uploading..." : "Choose from computer",
            h("input", {
              type: "file",
              accept: "image/jpeg,image/png,image/webp",
              className: "recipe-file-input-hidden",
              disabled: self.state.uploading,
              onChange: function (event) {
                self.handleFileSelect(event);
              },
            })
          )
        ),
        self.state.uploadMessage
          ? h(
              "p",
              { className: "recipe-tiktok-cover-status is-success" },
              self.state.uploadMessage
            )
          : null,
        self.state.uploadError
          ? h(
              "p",
              { className: "recipe-tiktok-cover-status is-error" },
              self.state.uploadError
            )
          : null,
        value
          ? h("img", {
              className: "recipe-hero-image-preview",
              src: value,
              alt: "",
            })
          : null
      );
    },
  });

  var RecipeVideoLinkControl = createClass({
    getInitialState: function () {
      return { loading: false, message: "", error: "" };
    },
    fetchCover: function () {
      var self = this;
      var videoUrl = (self.props.value || "").trim();
      var entry = self.props.entry;
      var slug =
        entry && entry.getIn
          ? entry.getIn(["data", "slug"]) || ""
          : "";

      if (!videoUrl) {
        self.setState({
          error: "Enter a TikTok video link first.",
          message: "",
        });
        return;
      }

      self.setState({ loading: true, message: "", error: "" });

      fetch("/api/tiktok/cover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: videoUrl, slug: slug }),
      })
        .then(function (response) {
          return response.json().then(function (data) {
            return { ok: response.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok || !result.data.image) {
            throw new Error(
              result.data.error || "Could not fetch the TikTok cover image."
            );
          }

          if (!setDraftField("image", result.data.image)) {
            throw new Error(
              "Cover fetched, but the hero image field could not be updated."
            );
          }
          if (result.data.imageAlt) {
            setDraftField("imageAlt", result.data.imageAlt);
          }

          self.setState({
            loading: false,
            message: result.data.persisted
              ? "Hero image and description updated from TikTok."
              : "Hero image updated from TikTok's temporary URL. Save a local copy if needed.",
            error: "",
          });
        })
        .catch(function (error) {
          self.setState({
            loading: false,
            message: "",
            error:
              (error && error.message) ||
              "Could not fetch the TikTok cover image.",
          });
        });
    },
    render: function () {
      var self = this;
      var value = this.props.value || "";

      return h(
        "div",
        { className: "recipe-tiktok-video" },
        h("input", {
          type: "url",
          className: "recipe-input",
          id: self.props.forID,
          value: value,
          placeholder: "https://www.tiktok.com/@creator/video/...",
          onChange: function (event) {
            self.props.onChange(event.target.value);
            if (self.state.message || self.state.error) {
              self.setState({ message: "", error: "" });
            }
          },
        }),
        h(
          "div",
          { className: "recipe-tiktok-cover-row" },
          h(
            "button",
            {
              type: "button",
              className: "recipe-tiktok-cover-btn",
              disabled: self.state.loading || !value.trim(),
              onClick: function () {
                self.fetchCover();
              },
            },
            self.state.loading ? "Fetching cover..." : "Use TikTok cover photo"
          ),
          self.state.message
            ? h(
                "p",
                { className: "recipe-tiktok-cover-status is-success" },
                self.state.message
              )
            : null,
          self.state.error
            ? h(
                "p",
                { className: "recipe-tiktok-cover-status is-error" },
                self.state.error
              )
            : null
        )
      );
    },
  });

  CMS.registerWidget("recipeUnit", RecipeUnitControl);
  CMS.registerWidget("recipeIngredient", RecipeIngredientControl);
  CMS.registerWidget("recipeSection", RecipeSectionControl);
  CMS.registerWidget("recipeStep", RecipeStepControl);
  CMS.registerWidget("recipeNotes", RecipeNotesControl);
  CMS.registerWidget("recipeTime", RecipeTimeControl);
  CMS.registerWidget("recipeIngredientsList", RecipeIngredientsListControl);
  CMS.registerWidget("recipeStepsList", RecipeStepsListControl);
  CMS.registerWidget("recipeVideoLink", RecipeVideoLinkControl);
  CMS.registerWidget("recipeHeroImage", RecipeHeroImageControl);

  CMS.registerEventListener({
    name: "preSave",
    handler: function () {
      try {
        fetch("/api/units/track", { method: "POST" });
      } catch (_error) {
        // Non-blocking - save should still proceed
      }
    },
  });
  })();
})(0);
