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

  CMS.init();
})(0);
