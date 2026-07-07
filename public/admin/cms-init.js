(function waitForCmsInit(attempt) {
  var CMS = window.CMS;

  if (!CMS) {
    if (attempt < 50) {
      return setTimeout(function () {
        waitForCmsInit(attempt + 1);
      }, 100);
    }
    console.error("Decap CMS is unavailable; cannot initialize.");
    return;
  }

  function syncDraftsFromGitHub(entry) {
    if (!entry) return;

    var collection = entry.get("collection");
    if (collection !== "recipes" && collection !== "articles") {
      return;
    }

    fetch("/api/cms/sync-drafts", { method: "POST" }).catch(function () {
      // Non-blocking — save/publish should still succeed
    });
  }

  CMS.registerEventListener({
    name: "postSave",
    handler: function (payload) {
      syncDraftsFromGitHub(payload.entry);
    },
  });

  CMS.registerEventListener({
    name: "postPublish",
    handler: function (payload) {
      syncDraftsFromGitHub(payload.entry);
    },
  });

  CMS.init();
})(0);
