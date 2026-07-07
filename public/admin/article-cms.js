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
    function fieldLabel(text) {
      return h("span", { className: "recipe-field-label" }, text);
    }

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

    function slugifyTitle(title) {
      return (title || "")
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
    }

    var IMAGE_PATTERN = /^!\[([^\]]*)\]\(([^)]+)\)$/;
    var RECIPE_EMBED_PATTERN = /^\{\{recipe:([a-z0-9]+(?:-[a-z0-9]+)*)\}\}$/;
    var ATTRIBUTION_PATTERN = /^[—–-]\s*(.+)$/;

    function isListLine(line) {
      var bullet = line.match(/^[-*]\s+(.+)$/);
      if (bullet) return { ordered: false, text: bullet[1] };

      var ordered = line.match(/^\d+\.\s+(.+)$/);
      if (ordered) return { ordered: true, text: ordered[1] };

      return null;
    }

    function parsePullQuote(chunk) {
      var lines = chunk.split("\n");
      if (!lines.every(function (line) {
        return line.indexOf("> ") === 0;
      })) {
        return null;
      }

      var stripped = lines.map(function (line) {
        return line.replace(/^>\s?/, "");
      });
      if (stripped.length === 0) return null;

      var lastLine = stripped[stripped.length - 1] || "";
      var attributionMatch = lastLine.match(ATTRIBUTION_PATTERN);

      if (attributionMatch && stripped.length > 1) {
        return {
          type: "pullquote",
          text: stripped.slice(0, -1).join("\n").trim(),
          attribution: attributionMatch[1].trim(),
        };
      }

      return {
        type: "pullquote",
        text: stripped.join("\n").trim(),
        attribution: "",
      };
    }

    function parseList(chunk) {
      var lines = chunk.split("\n").filter(function (line) {
        return line.trim();
      });
      if (lines.length === 0) return null;

      var parsed = lines.map(isListLine);
      if (parsed.some(function (line) {
        return line === null;
      })) {
        return null;
      }

      var items = parsed.map(function (line) {
        return line.text;
      });
      var ordered = parsed[0].ordered;

      if (
        !parsed.every(function (line) {
          return line.ordered === ordered;
        })
      ) {
        return null;
      }

      return { type: "list", ordered: ordered, items: items };
    }

    function parseChunk(chunk) {
      var trimmed = chunk.trim();
      if (!trimmed) return null;

      if (trimmed === "---") {
        return { type: "divider" };
      }

      var recipeMatch = trimmed.match(RECIPE_EMBED_PATTERN);
      if (recipeMatch) {
        return { type: "recipe-embed", slug: recipeMatch[1] };
      }

      var imageMatch = trimmed.match(IMAGE_PATTERN);
      if (imageMatch) {
        return { type: "image", alt: imageMatch[1], src: imageMatch[2] };
      }

      var lines = trimmed.split("\n");
      var firstLine = lines[0] || "";

      if (
        /^##\s+/.test(firstLine) &&
        !/^###\s+/.test(firstLine) &&
        lines.length === 1
      ) {
        return {
          type: "heading",
          level: 2,
          text: firstLine.replace(/^##\s+/, ""),
        };
      }

      if (/^###\s+/.test(firstLine) && lines.length === 1) {
        return {
          type: "heading",
          level: 3,
          text: firstLine.replace(/^###\s+/, ""),
        };
      }

      if (
        lines.every(function (line) {
          return line.indexOf("> ") === 0;
        })
      ) {
        return parsePullQuote(trimmed);
      }

      var list = parseList(trimmed);
      if (list) return list;

      return { type: "paragraph", text: trimmed };
    }

    function parseArticleBlocks(markdown) {
      var trimmed = (markdown || "").trim();
      if (!trimmed) return [];

      return trimmed
        .split(/\n\n+/)
        .map(parseChunk)
        .filter(function (block) {
          return block !== null;
        });
    }

    function serializeArticleBlocks(blocks) {
      return blocks
        .map(function (block) {
          switch (block.type) {
            case "heading":
              return (
                (block.level === 3 ? "### " : "## ") + (block.text || "").trim()
              );
            case "paragraph":
              return (block.text || "").trim();
            case "image":
              return (
                "![" + (block.alt || "") + "](" + (block.src || "") + ")"
              );
            case "pullquote": {
              var quoteLines = (block.text || "")
                .split("\n")
                .map(function (line) {
                  return "> " + line;
                })
                .join("\n");
              if (!(block.attribution || "").trim()) return quoteLines;
              return quoteLines + "\n> — " + block.attribution.trim();
            }
            case "list":
              return (block.items || [])
                .map(function (item, index) {
                  return block.ordered
                    ? index + 1 + ". " + item.trim()
                    : "- " + item.trim();
                })
                .join("\n");
            case "divider":
              return "---";
            case "recipe-embed":
              return "{{recipe:" + (block.slug || "") + "}}";
            default:
              return "";
          }
        })
        .filter(function (chunk) {
          return chunk.trim();
        })
        .join("\n\n")
        .trim();
    }

  var recipeCatalogPromise = null;

  function fetchRecipeCatalog() {
    if (!recipeCatalogPromise) {
      recipeCatalogPromise = fetch("/api/recipes/catalog")
        .then(function (response) {
          return response.json();
        })
        .then(function (data) {
          return data.recipes || [];
        })
        .catch(function () {
          return [];
        });
    }
    return recipeCatalogPromise;
  }

  var RecipeSlugPicker = createClass({
    getInitialState: function () {
      return { recipes: [], loading: true };
    },
    componentDidMount: function () {
      var self = this;
      fetchRecipeCatalog().then(function (recipes) {
        self.setState({ recipes: recipes, loading: false });
      });
    },
    render: function () {
      var self = this;
      var value = this.props.value || "";
      var listId = "article-recipe-list-" + self.props.forID;

      return h(
        "div",
        null,
        fieldLabel("Recipe slug"),
        h("input", {
          type: "text",
          list: listId,
          className: "recipe-input",
          id: self.props.forID,
          value: value,
          placeholder: "scallion-flatbread",
          onChange: function (event) {
            self.props.onChange(event.target.value.trim().toLowerCase());
          },
        }),
        h(
          "datalist",
          { id: listId },
          self.state.recipes.map(function (recipe) {
            return h("option", {
              key: recipe.slug,
              value: recipe.slug,
              label: recipe.title,
            });
          })
        ),
        self.state.loading
          ? h(
              "p",
              { className: "recipe-field-hint" },
              "Loading recipes..."
            )
          : null
      );
    },
  });

  var ArticleBodyControl = createClass({
    getInitialState: function () {
      return {
        blocks: parseArticleBlocks(this.props.value || ""),
      };
    },
    componentDidUpdate: function (prevProps) {
      if (prevProps.value === this.props.value) return;

      var serialized = serializeArticleBlocks(this.state.blocks);
      if (this.props.value === serialized) return;

      // CMS can briefly pass an empty body after save; don't wipe in-progress edits.
      if (!this.props.value && serialized) return;

      this.setState({
        blocks: parseArticleBlocks(this.props.value || ""),
      });
    },
    updateBlocks: function (blocks) {
      this.setState({ blocks: blocks });
      this.props.onChange(serializeArticleBlocks(blocks));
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

      function renderBlock(block, index) {
        if (block.type === "heading") {
          return h(
            "div",
            { key: index, className: "recipe-notes-block" },
            fieldLabel(block.level === 3 ? "Subheading (H3)" : "Heading (H2)"),
            h("input", {
              className: "recipe-header-input",
              value: block.text,
              placeholder: "Section title",
              onChange: function (event) {
                updateBlock(index, {
                  type: "heading",
                  level: block.level,
                  text: event.target.value,
                });
              },
            }),
            removeActions(function () {
              removeBlock(index);
            })
          );
        }

        if (block.type === "paragraph") {
          return h(
            "div",
            { key: index, className: "recipe-notes-block recipe-row-card" },
            fieldLabel("Paragraph"),
            h("textarea", {
              className: "recipe-textarea",
              value: block.text,
              placeholder: "Write your paragraph...",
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
        }

        if (block.type === "image") {
          return h(
            "div",
            { key: index, className: "recipe-notes-block recipe-row-card" },
            fieldLabel("Image"),
            h("input", {
              className: "recipe-input",
              value: block.src,
              placeholder: "/images/recipes/photo.jpg",
              onChange: function (event) {
                updateBlock(index, {
                  type: "image",
                  src: event.target.value,
                  alt: block.alt,
                });
              },
            }),
            h("input", {
              className: "recipe-input",
              style: { marginTop: "0.5rem" },
              value: block.alt,
              placeholder: "Image description (alt text)",
              onChange: function (event) {
                updateBlock(index, {
                  type: "image",
                  src: block.src,
                  alt: event.target.value,
                });
              },
            }),
            removeActions(function () {
              removeBlock(index);
            })
          );
        }

        if (block.type === "pullquote") {
          return h(
            "div",
            { key: index, className: "recipe-notes-block recipe-row-card" },
            fieldLabel("Pull quote"),
            h("textarea", {
              className: "recipe-textarea",
              value: block.text,
              placeholder: "Quote text",
              onChange: function (event) {
                updateBlock(index, {
                  type: "pullquote",
                  text: event.target.value,
                  attribution: block.attribution,
                });
              },
            }),
            h("input", {
              className: "recipe-input",
              style: { marginTop: "0.5rem" },
              value: block.attribution,
              placeholder: "Attribution — e.g. Julia Child",
              onChange: function (event) {
                updateBlock(index, {
                  type: "pullquote",
                  text: block.text,
                  attribution: event.target.value,
                });
              },
            }),
            removeActions(function () {
              removeBlock(index);
            })
          );
        }

        if (block.type === "list") {
          return h(
            "div",
            { key: index, className: "recipe-notes-block recipe-row-card" },
            fieldLabel(block.ordered ? "Numbered list" : "Bulleted list"),
            h(
              "label",
              { className: "article-list-toggle" },
              h("input", {
                type: "checkbox",
                checked: block.ordered,
                onChange: function (event) {
                  updateBlock(index, {
                    type: "list",
                    ordered: event.target.checked,
                    items: block.items,
                  });
                },
              }),
              " Numbered list"
            ),
            (block.items || []).map(function (item, itemIndex) {
              return h(
                "div",
                { key: itemIndex, className: "article-list-item-row" },
                h("input", {
                  className: "recipe-input",
                  value: item,
                  placeholder: "List item",
                  onChange: function (event) {
                    var nextItems = block.items.slice();
                    nextItems[itemIndex] = event.target.value;
                    updateBlock(index, {
                      type: "list",
                      ordered: block.ordered,
                      items: nextItems,
                    });
                  },
                }),
                h(
                  "button",
                  {
                    type: "button",
                    className: "recipe-list-remove",
                    onClick: function () {
                      updateBlock(index, {
                        type: "list",
                        ordered: block.ordered,
                        items: block.items.filter(function (_, i) {
                          return i !== itemIndex;
                        }),
                      });
                    },
                  },
                  "Remove item"
                )
              );
            }),
            h(
              "button",
              {
                type: "button",
                className: "recipe-notes-btn",
                onClick: function () {
                  updateBlock(index, {
                    type: "list",
                    ordered: block.ordered,
                    items: (block.items || []).concat([""]),
                  });
                },
              },
              "+ List item"
            ),
            removeActions(function () {
              removeBlock(index);
            })
          );
        }

        if (block.type === "divider") {
          return h(
            "div",
            { key: index, className: "recipe-notes-block article-divider-block" },
            h("hr", { className: "article-divider-preview" }),
            removeActions(function () {
              removeBlock(index);
            })
          );
        }

        if (block.type === "recipe-embed") {
          return h(
            "div",
            { key: index, className: "recipe-notes-block recipe-row-card" },
            h(RecipeSlugPicker, {
              value: block.slug,
              forID: self.props.forID + "-embed-" + index,
              onChange: function (value) {
                updateBlock(index, { type: "recipe-embed", slug: value });
              },
            }),
            removeActions(function () {
              removeBlock(index);
            })
          );
        }

        return null;
      }

      return h(
        "div",
        { className: "recipe-notes-editor", "data-article-list": "body" },
        blocks.length === 0
          ? h(
              "p",
              { className: "recipe-notes-empty" },
              "No content yet. Use the buttons below to add blocks."
            )
          : blocks.map(renderBlock),
        h(
          "div",
          { className: "recipe-notes-toolbar" },
          h(
            "button",
            {
              type: "button",
              className: "recipe-notes-btn",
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
              onClick: function () {
                addBlock({ type: "heading", level: 2, text: "" });
              },
            },
            "+ Heading"
          ),
          h(
            "button",
            {
              type: "button",
              className: "recipe-notes-btn",
              onClick: function () {
                addBlock({ type: "heading", level: 3, text: "" });
              },
            },
            "+ Subheading"
          ),
          h(
            "button",
            {
              type: "button",
              className: "recipe-notes-btn",
              onClick: function () {
                addBlock({ type: "image", src: "", alt: "" });
              },
            },
            "+ Image"
          ),
          h(
            "button",
            {
              type: "button",
              className: "recipe-notes-btn",
              onClick: function () {
                addBlock({
                  type: "pullquote",
                  text: "",
                  attribution: "",
                });
              },
            },
            "+ Pull quote"
          ),
          h(
            "button",
            {
              type: "button",
              className: "recipe-notes-btn",
              onClick: function () {
                addBlock({ type: "list", ordered: false, items: [""] });
              },
            },
            "+ List"
          ),
          h(
            "button",
            {
              type: "button",
              className: "recipe-notes-btn",
              onClick: function () {
                addBlock({ type: "divider" });
              },
            },
            "+ Divider"
          ),
          h(
            "button",
            {
              type: "button",
              className: "recipe-notes-btn",
              onClick: function () {
                addBlock({ type: "recipe-embed", slug: "" });
              },
            },
            "+ Recipe embed"
          )
        )
      );
    },
  });

  CMS.registerWidget("articleBody", ArticleBodyControl);
  CMS.registerWidget("recipeSlug", RecipeSlugPicker);

  var articleSlugState = {};

  function articleEntryKey(entry) {
    return entry.get("path") || entry.get("slug") || "new-article";
  }

  CMS.registerEventListener({
    name: "change",
    handler: function (payload) {
      var entry = payload.entry;
      if (!entry || entry.get("collection") !== "articles") {
        return payload;
      }

      var key = articleEntryKey(entry);
      var isNewEntry = entry.get("newRecord") === true;
      var title = (entry.getIn(["data", "title"]) || "").trim();
      var slug = (entry.getIn(["data", "slug"]) || "").trim();
      var state = articleSlugState[key] || {
        title: title,
        autoSlug: slugifyTitle(title),
        slugTouched: Boolean(slug && slug !== slugifyTitle(title)),
      };

      if (title !== state.title) {
        var nextAutoSlug = slugifyTitle(title);
        // Only auto-update slug from title on brand-new entries.
        if (
          isNewEntry &&
          (!state.slugTouched || !slug || slug === state.autoSlug)
        ) {
          entry = entry.setIn(["data", "slug"], nextAutoSlug);
          state.slugTouched = false;
        }
        state.title = title;
        state.autoSlug = nextAutoSlug;
      } else if (slug && slug !== state.autoSlug) {
        state.slugTouched = true;
      }

      articleSlugState[key] = state;
      return entry === payload.entry ? payload : { entry: entry };
    },
  });

  CMS.registerEventListener({
    name: "preSave",
    handler: function (data) {
      try {
        var entry = data.entry;
        if (!entry || entry.get("collection") !== "articles") {
          return data;
        }

        var title = entry.getIn(["data", "title"]) || "";
        var slug = (entry.getIn(["data", "slug"]) || "").trim();

        if (!slug && title) {
          return {
            entry: entry.setIn(["data", "slug"], slugifyTitle(title)),
          };
        }
      } catch (_error) {
        // Non-blocking
      }

      return data;
    },
  });
  })();
})(0);
