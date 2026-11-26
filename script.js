/* =========================================================
   GREENSTONE MERIDIAN INDUSTRIES LIMITED (GSMIL)
   script.js

   1. Configuration        6. Product filtering & enquiry buttons
   2. Helpers              7. Enquiry form (validation & submission)
   3. Mobile navigation    8. Scroll-reveal animation
   4. Header & active link 9. Back-to-top button
   5. Smooth scrolling     10. Footer year & initialisation
   ========================================================= */

(function () {
  "use strict";

  /* -------------------------------------------------------
     1. CONFIGURATION
     ------------------------------------------------------- */

  var CONFIG = {
    // Must match the mobile navigation breakpoint in style.css (max-width: 1180px)
    mobileNavBreakpoint: 1180,
    // Scroll distance (px) before the header changes style / back-to-top appears
    headerScrollThreshold: 10,
    backToTopThreshold: 600,

    /* FUTURE FORM INTEGRATION
       Until a real service is connected, the form validates input but does NOT
       send anything, and tells the visitor so honestly.
       To connect a service (for example Formspree, Getform, or your own server):
         1. Set `endpoint` to the service URL, e.g. 'https://formspree.io/f/xxxxxxx'
         2. Check the service accepts JSON POST requests (most do).
       No other change is needed. */
    form: {
      endpoint: "",
      // Seconds the submit button stays disabled after a successful send
      successCooldownSeconds: 10,
    },
  };

  /* Sections that are not in the navigation are mapped to the nav link that best contains them */
  var NAV_FALLBACK = { export: "products", why: "services" };

  /* -------------------------------------------------------
     2. HELPERS
     ------------------------------------------------------- */

  function $(selector, scope) {
    return (scope || document).querySelector(selector);
  }
  function $$(selector, scope) {
    return Array.prototype.slice.call(
      (scope || document).querySelectorAll(selector),
    );
  }

  function prefersReducedMotion() {
    return (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  /* Run a function at most once per animation frame (keeps scroll handlers light) */
  function onFrame(fn) {
    var waiting = false;
    return function () {
      if (waiting) return;
      waiting = true;
      window.requestAnimationFrame(function () {
        waiting = false;
        fn();
      });
    };
  }

  /* Current height of the sticky header, used to offset scroll positions */
  function headerHeight() {
    var header = $("#site-header");
    return header ? header.offsetHeight : 0;
  }

  /* Smoothly scroll to an element, accounting for the sticky header */
  function scrollToElement(target, updateHash) {
    if (!target) return;
    var top =
      target.getBoundingClientRect().top +
      window.pageYOffset -
      headerHeight() +
      1;
    window.scrollTo({
      top: Math.max(top, 0),
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });

    // Keep the URL in sync and move keyboard focus to the section for accessibility
    if (updateHash && target.id && window.history && window.history.pushState) {
      window.history.pushState(null, "", "#" + target.id);
    }
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }

  /* -------------------------------------------------------
     3. MOBILE NAVIGATION
     ------------------------------------------------------- */

  function initMobileNav() {
    var toggle = $("#nav-toggle");
    var nav = $("#primary-nav");
    var header = $("#site-header");
    if (!toggle || !nav) return;

    function setOpen(open, returnFocus) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute(
        "aria-label",
        open ? "Close navigation menu" : "Open navigation menu",
      );
      if (!open && returnFocus) toggle.focus();
    }

    // Hamburger button
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    // Close after choosing any link or button inside the menu
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false);
    });

    // Close when clicking outside the header
    document.addEventListener("click", function (event) {
      if (header && !header.contains(event.target)) setOpen(false);
    });

    // Escape closes the menu and returns focus to the hamburger button
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open"))
        setOpen(false, true);
    });

    // Close if keyboard focus leaves the header entirely
    if (header) {
      header.addEventListener("focusout", function (event) {
        if (event.relatedTarget && !header.contains(event.relatedTarget))
          setOpen(false);
      });
    }

    // Reset when the viewport grows to the desktop layout
    window.addEventListener(
      "resize",
      onFrame(function () {
        if (window.innerWidth > CONFIG.mobileNavBreakpoint) setOpen(false);
      }),
    );
  }

  /* -------------------------------------------------------
     4. STICKY HEADER STATE & ACTIVE NAVIGATION LINK
     ------------------------------------------------------- */

  function initHeaderAndActiveLink() {
    var header = $("#site-header");
    var navLinks = $$(".nav-link");
    var sections = $$("main section[id]");

    function updateHeader() {
      if (header)
        header.classList.toggle(
          "is-scrolled",
          window.pageYOffset > CONFIG.headerScrollThreshold,
        );
    }

    function updateActiveLink() {
      if (!navLinks.length || !sections.length) return;
      var marker =
        window.pageYOffset + headerHeight() + window.innerHeight * 0.25;
      var currentId = sections[0].id;

      // The current section is the last one whose top has passed the marker line
      sections.forEach(function (section) {
        if (section.offsetTop <= marker) currentId = section.id;
      });
      currentId = NAV_FALLBACK[currentId] || currentId;

      // At the very bottom of the page, treat the last section as current
      if (
        window.innerHeight + window.pageYOffset >=
        document.documentElement.scrollHeight - 4
      ) {
        currentId = "contact";
      }

      navLinks.forEach(function (link) {
        var active = link.getAttribute("href") === "#" + currentId;
        link.classList.toggle("is-active", active);
        if (active) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    }

    var update = onFrame(function () {
      updateHeader();
      updateActiveLink();
    });
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    updateHeader();
    updateActiveLink();
  }

  /* -------------------------------------------------------
     5. SMOOTH SCROLLING FOR INTERNAL LINKS
     ------------------------------------------------------- */

  function initSmoothScroll() {
    document.addEventListener("click", function (event) {
      var link = event.target.closest('a[href^="#"]');
      if (!link) return;

      var hash = link.getAttribute("href");
      if (hash.length < 2) return; // ignore bare "#"

      var target = document.getElementById(hash.slice(1));
      if (!target) return;

      event.preventDefault();

      // Footer category links ask for a product filter to be applied first
      var filterName = link.getAttribute("data-filter-link");
      if (filterName) applyProductFilter(filterName);

      // Quotation / partnership buttons pre-select the matching enquiry category
      var category = link.getAttribute("data-category");
      if (category) selectEnquiryCategory(category);

      scrollToElement(target, true);
    });
  }

  /* -------------------------------------------------------
     6. PRODUCT FILTERING & ENQUIRY BUTTONS
     ------------------------------------------------------- */

  function applyProductFilter(filter) {
    var buttons = $$(".filter-btn");
    var products = $$("#product-grid .product");
    var emptyMessage = $("#filter-empty");
    if (!buttons.length || !products.length) return;

    // Fall back to "all" if the requested filter does not exist
    var valid = buttons.some(function (b) {
      return b.getAttribute("data-filter") === filter;
    });
    if (!valid) filter = "all";

    buttons.forEach(function (button) {
      var active = button.getAttribute("data-filter") === filter;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    var visibleCount = 0;
    products.forEach(function (product) {
      var show =
        filter === "all" || product.getAttribute("data-category") === filter;
      product.classList.toggle("is-hidden", !show);
      if (show) visibleCount++;
    });

    if (emptyMessage) emptyMessage.hidden = visibleCount > 0;
  }

  /* Pre-select an enquiry category if it exists in the dropdown */
  function selectEnquiryCategory(category) {
    var select = $("#enq-category");
    if (!select) return;
    var match = Array.prototype.slice
      .call(select.options)
      .some(function (option) {
        if (option.value === category || option.text === category) {
          select.value = option.value;
          return true;
        }
        return false;
      });
    if (match) clearFieldError(select);
  }

  function initProducts() {
    // Category filter buttons
    $$(".filter-btn").forEach(function (button) {
      button.addEventListener("click", function () {
        applyProductFilter(button.getAttribute("data-filter"));
      });
    });

    // Product enquiry buttons: fill the form, then take the visitor to it
    $$(".enquire-btn").forEach(function (button) {
      button.addEventListener("click", function () {
        var productField = $("#enq-product");
        var messageField = $("#enq-message");
        var product = button.getAttribute("data-product") || "";

        if (productField) productField.value = product;
        selectEnquiryCategory("Product Enquiry");
        scrollToElement($("#contact"), true);

        // Move focus to the message box so the visitor can continue typing
        if (messageField) {
          window.setTimeout(
            function () {
              messageField.focus({ preventScroll: true });
            },
            prefersReducedMotion() ? 0 : 500,
          );
        }
      });
    });
  }

  /* -------------------------------------------------------
     7. ENQUIRY FORM: VALIDATION & SUBMISSION
     ------------------------------------------------------- */

  // Required fields and their error messages (IDs match index.html)
  var FIELD_RULES = [
    {
      id: "enq-name",
      error: "err-name",
      message: "Please enter your full name.",
    },
    {
      id: "enq-email",
      error: "err-email",
      message: "Please enter your email address.",
      type: "email",
      invalidMessage:
        "Please enter a valid email address, for example name@company.com.",
    },
    {
      id: "enq-country",
      error: "err-country",
      message: "Please enter your country.",
    },
    {
      id: "enq-category",
      error: "err-category",
      message: "Please select an enquiry category.",
    },
    {
      id: "enq-message",
      error: "err-message",
      message: "Please enter a message so we can understand your enquiry.",
    },
  ];

  var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var isSubmitting = false;

  function ruleFor(field) {
    for (var i = 0; i < FIELD_RULES.length; i++) {
      if (FIELD_RULES[i].id === field.id) return FIELD_RULES[i];
    }
    return null;
  }

  /* Returns an error message for a field, or an empty string if valid */
  function getFieldError(field) {
    var rule = ruleFor(field);
    if (!rule) return "";
    var value = field.value.trim();
    if (!value) return rule.message;
    if (rule.type === "email" && !EMAIL_PATTERN.test(value))
      return rule.invalidMessage;
    return "";
  }

  function showFieldError(field, message) {
    var rule = ruleFor(field);
    var errorEl = rule ? document.getElementById(rule.error) : null;
    field.setAttribute("aria-invalid", "true");
    if (errorEl) {
      errorEl.textContent = message;
      field.setAttribute("aria-describedby", rule.error);
    }
  }

  function clearFieldError(field) {
    var rule = ruleFor(field);
    var errorEl = rule ? document.getElementById(rule.error) : null;
    field.removeAttribute("aria-invalid");
    field.removeAttribute("aria-describedby");
    if (errorEl) errorEl.textContent = "";
  }

  function setStatus(message, type) {
    var status = $("#form-status");
    if (!status) return;
    status.textContent = message;
    status.classList.remove("is-success", "is-error");
    if (type) status.classList.add("is-" + type);
  }

  /* Validate every required field; returns the first invalid field (or null) */
  function validateForm() {
    var firstInvalid = null;
    FIELD_RULES.forEach(function (rule) {
      var field = document.getElementById(rule.id);
      if (!field) return;
      var message = getFieldError(field);
      if (message) {
        showFieldError(field, message);
        if (!firstInvalid) firstInvalid = field;
      } else {
        clearFieldError(field);
      }
    });
    return firstInvalid;
  }

  /* Sends the enquiry if an endpoint is configured. Resolves to { delivered: boolean } */
  function sendEnquiry(data) {
    if (!CONFIG.form.endpoint) {
      // No backend connected: nothing is sent, and the caller says so honestly
      return Promise.resolve({ delivered: false });
    }
    return fetch(CONFIG.form.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(data),
    }).then(function (response) {
      if (!response.ok)
        throw new Error("Request failed with status " + response.status);
      return { delivered: true };
    });
  }

  function initEnquiryForm() {
    var form = $("#enquiry-form");
    if (!form) return;
    var submitButton = $('button[type="submit"]', form);

    // Live validation: check on leaving a field, and clear errors as the visitor corrects them
    FIELD_RULES.forEach(function (rule) {
      var field = document.getElementById(rule.id);
      if (!field) return;
      field.addEventListener("blur", function () {
        var message = getFieldError(field);
        if (message) showFieldError(field, message);
        else clearFieldError(field);
      });
      var clearEvent = field.tagName === "SELECT" ? "change" : "input";
      field.addEventListener(clearEvent, function () {
        if (
          field.getAttribute("aria-invalid") === "true" &&
          !getFieldError(field)
        )
          clearFieldError(field);
      });
    });

    function lockSubmit(locked, label) {
      isSubmitting = locked;
      if (!submitButton) return;
      submitButton.disabled = locked;
      if (label !== undefined) submitButton.textContent = label;
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (isSubmitting) return; // prevents accidental repeated submissions

      var firstInvalid = validateForm();
      if (firstInvalid) {
        setStatus(
          "Please correct the highlighted fields and try again.",
          "error",
        );
        firstInvalid.focus();
        return;
      }

      var data = {};
      new FormData(form).forEach(function (value, key) {
        data[key] = String(value).trim();
      });
      data.source = "greenstonemeridian.com";

      var originalLabel = submitButton ? submitButton.textContent : "";
      lockSubmit(true, "Please wait...");
      setStatus("Checking your enquiry...", "");

      sendEnquiry(data)
        .then(function (result) {
          if (result.delivered) {
            setStatus(
              "Thank you. Your enquiry has been sent to GSMIL. We will respond using the details you provided.",
              "success",
            );
            form.reset();
            // Short cooldown after a successful send to stop duplicate submissions
            window.setTimeout(function () {
              lockSubmit(false, originalLabel);
            }, CONFIG.form.successCooldownSeconds * 1000);
          } else {
            // Honest message: the form is not yet connected, so nothing has been delivered
            setStatus(
              "Your details are complete, but this website is not yet connected to an enquiry service, so your message has NOT been sent. Please contact GSMIL through its official channels once they are published.",
              "error",
            );
            window.setTimeout(function () {
              lockSubmit(false, originalLabel);
            }, 1500);
          }
        })
        .catch(function () {
          setStatus(
            "Sorry, your enquiry could not be sent. Please try again shortly. Your details have been kept in the form.",
            "error",
          );
          lockSubmit(false, originalLabel);
        });
    });
  }

  /* -------------------------------------------------------
     8. SCROLL-REVEAL ANIMATION
     ------------------------------------------------------- */

  function initReveal() {
    var items = $$(".reveal");
    if (!items.length) return;

    // Show everything immediately if animation is unwanted or unsupported
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      items.forEach(function (item) {
        item.classList.add("is-visible");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target); // animate once only
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );

    items.forEach(function (item) {
      observer.observe(item);
    });
  }

  /* -------------------------------------------------------
     9. BACK-TO-TOP BUTTON
     ------------------------------------------------------- */

  function initBackToTop() {
    // Uses an existing .back-to-top element if you add one to the HTML later;
    // otherwise the button (and its styles) are created here.
    var button = $(".back-to-top");

    if (!button) {
      var style = document.createElement("style");
      style.textContent =
        ".back-to-top{position:fixed;right:1.25rem;bottom:1.25rem;z-index:90;display:flex;align-items:center;justify-content:center;" +
        "width:46px;height:46px;padding:0;border:0;border-radius:50%;background:var(--gold,#C6A15B);color:var(--navy,#10243A);" +
        "cursor:pointer;box-shadow:0 10px 28px rgba(16,36,58,.25);opacity:0;visibility:hidden;transform:translateY(10px);" +
        "transition:opacity .3s ease,transform .3s ease,visibility .3s ease,background .3s ease}" +
        ".back-to-top:hover{background:#D4B173}" +
        ".back-to-top:focus-visible{outline:3px solid var(--navy,#10243A);outline-offset:3px}" +
        ".back-to-top.is-visible{opacity:1;visibility:visible;transform:none}";
      document.head.appendChild(style);

      button = document.createElement("button");
      button.type = "button";
      button.className = "back-to-top";
      button.setAttribute("aria-label", "Back to top of page");
      button.innerHTML =
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
      document.body.appendChild(button);
    }

    button.addEventListener("click", function () {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
      var home = document.getElementById("home");
      if (home) {
        home.setAttribute("tabindex", "-1");
        home.focus({ preventScroll: true });
      }
    });

    var update = onFrame(function () {
      button.classList.toggle(
        "is-visible",
        window.pageYOffset > CONFIG.backToTopThreshold,
      );
    });
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  /* -------------------------------------------------------
     10. FOOTER YEAR & INITIALISATION
     ------------------------------------------------------- */

  function initFooterYear() {
    var year = $("#year");
    if (year) year.textContent = String(new Date().getFullYear());
  }

  function init() {
    // Enables the CSS reveal animation (content stays visible if JavaScript fails)
    document.documentElement.classList.add("js");

    initMobileNav();
    initHeaderAndActiveLink();
    initSmoothScroll();
    initProducts();
    initEnquiryForm();
    initReveal();
    initBackToTop();
    initFooterYear();
  }

  // Run after the DOM is ready (the script is also loaded with "defer")
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
