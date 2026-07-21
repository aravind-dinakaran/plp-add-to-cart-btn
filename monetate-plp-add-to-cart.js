/**
 * Monetate: PLP "Add To Cart" button injection
 *
 * Appends an Add To Cart CTA to each product card on the PLP grid.
 * On click, opens Academy Quick View via window.launchASOQuickView.
 */
(function () {
  "use strict";

  console.log("[ATC-PLP-OUTDOOR] TEST: Injecting ATC button on PLPs for Outdoors");

  var BUTTON_CLASS = "mt-plp-atc-btn";
  var CARD_MARK_ATTR = "data-mt-plp-atc";
  var STYLE_ID = "mt-plp-atc-styles";
  var OBSERVER_KEY = "__mtPlpAtcObserver";
  var DUMMY_CHILD_SKU = "123456789";

  var CARD_SELECTOR = '[data-auid="ProductCard"][data-productid]';
  var NATIVE_ATC_SELECTOR = '[data-auid="PLP_AddToCart"], [data-auid="PLP_QV_AddToCart"]';
  var GRID_SELECTOR = "#productGrid, [data-auid='productGridDesktop'], [data-auid='productListingDesktop']";

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) {
      return;
    }

    var style = document.createElement("style");
    style.id = STYLE_ID;
    // Pin ATC to the card bottom via absolute positioning only.
    // Native title/price/badges/image keep their normal flow; padding reserves space.
    style.textContent =
      '[data-auid="ProductCard"][' + CARD_MARK_ATTR + '="true"]{' +
        "position:relative;" +
        "box-sizing:border-box;" +
        "padding-bottom:5.25rem;" +
      "}" +
      "." + BUTTON_CLASS + "{" +
        "position:absolute;" +
        // Match whiteCard horizontal padding so left edge aligns with title/price.
        "left:16px;" +
        "right:auto;" +
        "bottom:0.75rem;" +
        "display:inline-block;" +
        "width:auto;" +
        "max-width:calc(100% - 32px);" +
        "box-sizing:border-box;" +
        "margin:0;" +
        "padding:0.875rem 0.75rem;" +
        "background-color:#1946C8;" +
        "color:#ffffff;" +
        "border:none;" +
        "border-radius:4px;" +
        'font-family:"Open Sans",sans-serif;' +
        "font-size:1rem;" +
        "font-weight:700;" +
        "line-height:1.25;" +
        "text-align:center;" +
        "cursor:pointer;" +
        "appearance:none;" +
        "-webkit-appearance:none;" +
        "z-index:1;" +
      "}" +
      "." + BUTTON_CLASS + ":hover," +
      "." + BUTTON_CLASS + ":focus{" +
        "background-color:#004080;" +
        "color:#ffffff;" +
        "outline:none;" +
      "}" +
      "." + BUTTON_CLASS + ":focus-visible{" +
        "outline:2px solid #004080;" +
        "outline-offset:2px;" +
      "}";

    document.head.appendChild(style);
  }

  function launchQuickView(parentSku) {
    if (typeof window.launchASOQuickView !== "function") {
      console.warn("[mt-plp-atc] launchASOQuickView is not available.");
      return;
    }

    window.launchASOQuickView({
      item: {
        other_client_item_ids: {
          identifiers: {
            parent_sku: parentSku,
            sku: DUMMY_CHILD_SKU,
            skus: [DUMMY_CHILD_SKU]
          }
        },
        sku: DUMMY_CHILD_SKU,
        skus: [DUMMY_CHILD_SKU]
      }
    });
  }

  function createButton(parentSku) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = BUTTON_CLASS;
    button.textContent = "Add To Cart";
    button.setAttribute("aria-label", "Add To Cart");
    button.setAttribute("data-mt-parent-sku", parentSku);

    button.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      launchQuickView(parentSku);
    });

    return button;
  }

  function injectButtonIntoCard(card) {
    if (!card || card.getAttribute(CARD_MARK_ATTR) === "true") {
      return;
    }

    // Native PLP ATC already present — skip Monetate injection and mark processed.
    if (card.querySelector(NATIVE_ATC_SELECTOR)) {
      card.setAttribute(CARD_MARK_ATTR, "true");
      return;
    }

    if (card.querySelector("." + BUTTON_CLASS)) {
      card.setAttribute(CARD_MARK_ATTR, "true");
      return;
    }

    var parentSku = (card.getAttribute("data-productid") || "").trim();
    if (!parentSku) {
      // Missing, empty, or whitespace-only — skip without marking processed.
      return;
    }

    // Append on the card root so absolute bottom pins to the stretched grid cell.
    card.appendChild(createButton(parentSku));
    card.setAttribute(CARD_MARK_ATTR, "true");
  }

  function injectButtons(root) {
    var scope = root && root.querySelectorAll ? root : document;
    var cards = scope.querySelectorAll(CARD_SELECTOR);

    // If root itself is a product card, include it.
    if (
      root &&
      root.nodeType === 1 &&
      root.matches &&
      root.matches(CARD_SELECTOR) &&
      root.getAttribute(CARD_MARK_ATTR) !== "true"
    ) {
      injectButtonIntoCard(root);
    }

    for (var i = 0; i < cards.length; i++) {
      injectButtonIntoCard(cards[i]);
    }
  }

  function observeGrid() {
    if (window[OBSERVER_KEY]) {
      window[OBSERVER_KEY].disconnect();
    }

    var observer = new MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var mutation = mutations[i];
        if (!mutation.addedNodes || !mutation.addedNodes.length) {
          continue;
        }

        for (var j = 0; j < mutation.addedNodes.length; j++) {
          var node = mutation.addedNodes[j];
          if (node.nodeType !== 1) {
            continue;
          }
          injectButtons(node);
        }
      }
    });

    var observeTarget =
      document.querySelector(GRID_SELECTOR) || document.documentElement;

    observer.observe(observeTarget, {
      childList: true,
      subtree: true
    });

    window[OBSERVER_KEY] = observer;
  }

  function init() {
    injectStyles();
    injectButtons(document);
    observeGrid();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
