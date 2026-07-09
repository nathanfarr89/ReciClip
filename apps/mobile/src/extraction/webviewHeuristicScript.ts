/**
 * Runs inside the hidden WebView, against the real rendered DOM (so, unlike
 * the proxy's static Cheerio parse, this sees content injected by the
 * page's own JS and can survive simple bot-check challenges that execute
 * JS to pass). Posts a JSON result (or null) back to React Native.
 */
export const WEBVIEW_HEURISTIC_SCRIPT = `
(function () {
  function text(el) { return el ? (el.textContent || '').trim() : ''; }
  function uniq(list) {
    var seen = {};
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var v = (list[i] || '').trim();
      if (v && !seen[v]) { seen[v] = true; out.push(v); }
    }
    return out;
  }
  function mapText(nodeList) {
    return Array.prototype.map.call(nodeList, text);
  }

  try {
    var title =
      text(document.querySelector('[itemprop="name"]')) ||
      text(document.querySelector('h1')) ||
      document.title;

    var ingredients = uniq(mapText(document.querySelectorAll(
      '[itemprop="recipeIngredient"], [itemprop="ingredients"], .recipe-ingredient, .ingredient, li[class*="ingredient"]'
    )));

    var steps = uniq(mapText(document.querySelectorAll(
      '[itemprop="recipeInstructions"] li, [itemprop="recipeInstructions"] p, .recipe-instructions li, .instructions li, li[class*="instruction"], li[class*="direction"]'
    )));

    var imageEl = document.querySelector('[itemprop="image"]') || document.querySelector('meta[property="og:image"]');
    var imageUrl = imageEl ? (imageEl.getAttribute('src') || imageEl.getAttribute('content')) : null;

    var result = (title && ingredients.length > 0 && steps.length > 0)
      ? { title: title, ingredients: ingredients, steps: steps, imageUrl: imageUrl }
      : null;

    window.ReactNativeWebView.postMessage(JSON.stringify(result));
  } catch (err) {
    window.ReactNativeWebView.postMessage(JSON.stringify(null));
  }
  true;
})();
`;
