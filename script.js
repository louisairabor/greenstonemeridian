/* =========================================================
   GREENSTONE MERIDIAN INDUSTRIES LIMITED (GSMIL)
   script.js

   1. Configuration         6. Product filtering & enquiry buttons
   2. Helpers               7. Enquiry form (validation & submission)
   3. Mobile navigation     8. Scroll-reveal animation
   4. Header & active link  9. Back-to-top button
   5. Smooth scrolling      10. Hero slider
                            11. Footer year & initialisation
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
  var NAV_FALLBACK = {
    export: "products",
    why: "services",
    about: "home",
    news: "home",
  };

  /* Set by initNavIndicator(); lets the active-link logic move the sliding underline */
  var syncIndicator = function () {};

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

    var drops = $$(".has-dropdown", nav);
    var closeTimer;
    // Hover-to-open only on desktop-width screens that actually have a hover-capable pointer
    var hoverMQ = window.matchMedia(
      "(min-width: " +
        (CONFIG.mobileNavBreakpoint + 1) +
        "px) and (hover: hover)",
    );
    $$(".nav-list > li", nav).forEach(function (li, i) {
      li.style.setProperty("--n", i); // stagger order for the mobile menu
    });

    function setDrop(li, open) {
      li.classList.toggle("is-open", open);
      $(".dd-toggle", li).setAttribute("aria-expanded", String(open));
    }
    function closeDrops(except) {
      drops.forEach(function (li) {
        if (li !== except) setDrop(li, false);
      });
    }

    function setOpen(open, returnFocus) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute(
        "aria-label",
        open ? "Close navigation menu" : "Open navigation menu",
      );
      if (!open) closeDrops();
      if (!open && returnFocus) toggle.focus();
    }

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    drops.forEach(function (li) {
      $(".dd-toggle", li).addEventListener("click", function () {
        var open = !li.classList.contains("is-open");
        closeDrops(li);
        setDrop(li, open);
      });
      li.addEventListener("mouseenter", function () {
        if (!hoverMQ.matches) return;
        clearTimeout(closeTimer);
        closeDrops(li);
        setDrop(li, true);
      });
      li.addEventListener("mouseleave", function () {
        if (!hoverMQ.matches) return;
        closeTimer = window.setTimeout(function () {
          setDrop(li, false);
        }, 160);
      });
      li.addEventListener("focusout", function (event) {
        if (event.relatedTarget && !li.contains(event.relatedTarget))
          setDrop(li, false);
      });
    });

    // Choosing any link closes the menu
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a, .btn-search")) setOpen(false);
    });

    // Clicking outside the header closes everything
    document.addEventListener("click", function (event) {
      if (header && !header.contains(event.target)) setOpen(false);
    });

    // Escape closes an open dropdown first, then the mobile menu
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      var openDrop = drops.filter(function (li) {
        return li.classList.contains("is-open");
      })[0];
      if (openDrop) {
        setDrop(openDrop, false);
        $(".dd-toggle", openDrop).focus();
      } else if (nav.classList.contains("is-open")) {
        setOpen(false, true);
      }
    });

    if (header) {
      header.addEventListener("focusout", function (event) {
        if (event.relatedTarget && !header.contains(event.relatedTarget))
          setOpen(false);
      });
    }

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
      // Pages with data-static-nav (About) mark their own current link in the HTML
      if (document.body.hasAttribute("data-static-nav")) return;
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
      syncIndicator();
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
    // Trust-bar items join the reveal; siblings in grids appear one after another
    $$(".trust-item").forEach(function (el) {
      el.classList.add("reveal");
    });
    [".trust-list", ".service-cards", ".news-grid"].forEach(function (sel) {
      $$(".reveal", $(sel) || document.createElement("div")).forEach(
        function (el, i) {
          el.style.setProperty("--d", i * 0.12 + "s");
        },
      );
    });

    var items = $$(".reveal");
    if (!items.length) return;

    // Once the reveal finishes, hover transitions take over again
    items.forEach(function (item) {
      item.addEventListener("transitionend", function (event) {
        if (event.target === item && event.propertyName === "opacity")
          item.classList.add("is-done");
      });
    });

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
            observer.unobserve(entry.target);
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
     10. HERO SLIDER
     ------------------------------------------------------- */

  function initHeroSlider() {
    var slides = $$(".hero-slide");
    var dots = $$(".hero-dot");
    var prev = $("#heroPrev");
    var next = $("#heroNext");
    if (!slides.length) return;

    var current = 0;
    var total = slides.length;
    var timer = null;
    var DELAY = 5500; // ms between auto-advances

    function goTo(index) {
      slides[current].classList.remove("is-active");
      slides[current].setAttribute("aria-hidden", "true");
      dots[current].classList.remove("is-active");
      dots[current].setAttribute("aria-selected", "false");

      current = (index + total) % total;

      slides[current].classList.add("is-active");
      slides[current].setAttribute("aria-hidden", "false");
      dots[current].classList.add("is-active");
      dots[current].setAttribute("aria-selected", "true");
    }

    function startAuto() {
      clearInterval(timer);
      timer = setInterval(function () {
        goTo(current + 1);
      }, DELAY);
    }

    function stopAuto() {
      clearInterval(timer);
    }

    // Arrow controls
    if (prev)
      prev.addEventListener("click", function () {
        goTo(current - 1);
        startAuto();
      });
    if (next)
      next.addEventListener("click", function () {
        goTo(current + 1);
        startAuto();
      });

    // Dot controls
    dots.forEach(function (dot, i) {
      dot.addEventListener("click", function () {
        goTo(i);
        startAuto();
      });
    });

    // Keyboard left/right on focused arrows
    document.addEventListener("keydown", function (e) {
      var hero = document.querySelector(".hero");
      if (!hero) return;
      // Leave arrow keys alone inside form fields and the navigation menus
      if (
        e.target.closest &&
        e.target.closest("input, textarea, select, .primary-nav")
      )
        return;
      if (e.key === "ArrowLeft") {
        goTo(current - 1);
        startAuto();
      }
      if (e.key === "ArrowRight") {
        goTo(current + 1);
        startAuto();
      }
    });

    // Pause on hover
    var heroEl = document.querySelector(".hero");
    if (heroEl) {
      heroEl.addEventListener("mouseenter", function () {
        stopAuto();
        heroEl.classList.add("is-paused"); // freezes the dot timer
      });
      heroEl.addEventListener("mouseleave", function () {
        heroEl.classList.remove("is-paused");
        if (!prefersReducedMotion()) startAuto();
      });
    }

    // Touch swipe support
    var touchStartX = 0;
    if (heroEl) {
      heroEl.addEventListener(
        "touchstart",
        function (e) {
          touchStartX = e.changedTouches[0].screenX;
        },
        { passive: true },
      );
      heroEl.addEventListener(
        "touchend",
        function (e) {
          var diff = touchStartX - e.changedTouches[0].screenX;
          if (Math.abs(diff) > 40) {
            goTo(diff > 0 ? current + 1 : current - 1);
            startAuto();
          }
        },
        { passive: true },
      );
    }

    // Respect reduced-motion: skip autoplay
    if (!prefersReducedMotion()) startAuto();
    else if (heroEl) heroEl.classList.add("no-auto");
  }

  /* -------------------------------------------------------
     11. FOOTER YEAR & INITIALISATION
     ------------------------------------------------------- */

  function initFooterYear() {
    var year = $("#year");
    if (year) year.textContent = String(new Date().getFullYear());
  }

  /* -------------------------------------------------------
     MOTION: headline lines, nav underline, scroll effects, counters
     ------------------------------------------------------- */

  /* Wrap each <br>-separated headline line so CSS can reveal them one by one */
  function splitHeroTitles() {
    $$(".hero-title").forEach(function (title) {
      title.innerHTML = title.innerHTML
        .split(/<br\s*\/?>/i)
        .map(function (line, i) {
          return (
            '<span class="hero-line" style="--l:' +
            i +
            '"><span>' +
            line.trim() +
            "</span></span>"
          );
        })
        .join(" ");
    });
  }

  /* Gold underline that glides to the hovered link and rests on the active one */
  function initNavIndicator() {
    var list = $(".nav-list");
    if (!list) return;
    var bar = document.createElement("li");
    bar.className = "nav-indicator";
    bar.setAttribute("aria-hidden", "true");
    list.appendChild(bar);

    function place(link) {
      if (!link) return;
      var l = link.getBoundingClientRect();
      var p = list.getBoundingClientRect();
      bar.style.setProperty("--x", l.left - p.left + 12 + "px");
      bar.style.setProperty("--w", Math.max(l.width - 24, 0) + "px");
      window.requestAnimationFrame(function () {
        bar.classList.add("is-ready"); // first placement fades in without sliding
      });
    }
    function rest() {
      place($(".nav-link.is-active", list));
    }
    syncIndicator = rest;

    $$(".nav-link", list).forEach(function (link) {
      link.addEventListener("mouseenter", function () {
        place(link);
      });
      link.addEventListener("focus", function () {
        place(link);
      });
    });
    list.addEventListener("mouseleave", rest);
    list.addEventListener("focusout", function (event) {
      if (!list.contains(event.relatedTarget)) rest();
    });
    window.addEventListener("resize", onFrame(rest));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(rest);
    rest();
  }

  /* Header progress bar and a gentle parallax on the About image */
  function initScrollEffects() {
    var header = $("#site-header");
    var bar = document.createElement("div");
    bar.className = "scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    if (header) header.appendChild(bar);
    var about = $(".about-img-col");

    var update = onFrame(function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.setProperty(
        "--p",
        max > 0 ? Math.min(window.pageYOffset / max, 1) : 0,
      );
      if (!about || prefersReducedMotion()) return;
      var r = about.getBoundingClientRect();
      var vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh) return;
      var p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
      p = Math.max(-1, Math.min(1, p));
      about.style.setProperty("--par", (-p * r.height * 0.1).toFixed(1) + "px");
    });
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* Count the About stats up from zero when they scroll into view */
  function initCountUp() {
    var els = $$(".stat-num");
    if (
      !els.length ||
      prefersReducedMotion() ||
      !("IntersectionObserver" in window)
    )
      return;
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          io.unobserve(entry.target);
          var el = entry.target;
          var m = el.textContent.match(/^(\d+)(.*)$/);
          if (!m) return;
          var end = Number(m[1]);
          var start = performance.now();
          (function step(now) {
            var k = Math.min((now - start) / 1400, 1);
            el.textContent = Math.round(end * (1 - Math.pow(1 - k, 4))) + m[2];
            if (k < 1) window.requestAnimationFrame(step);
          })(start);
        });
      },
      { threshold: 0.6 },
    );
    els.forEach(function (el) {
      io.observe(el);
    });
  }

  /* -------------------------------------------------------
     SEARCH MODAL
     Searches the text of this page (sections, services, news).
     The spinner delay is a short pause for feedback; to search a real
     backend later, replace search() with a fetch() that returns the same items.
     ------------------------------------------------------- */

  function initSearch() {
    var modal = $("#search-modal");
    var input = $("#search-input");
    var body = $("#search-body");
    if (!modal || !input || !body || typeof modal.showModal !== "function")
      return;

    var index = null;
    var timer;
    var token = 0;

    function clean(s) {
      return String(s || "")
        .replace(/\s+/g, " ")
        .trim();
    }
    function text(el) {
      return clean(el.innerText || el.textContent);
    }
    function esc(s) {
      return s.replace(/[&<>"]/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
      });
    }
    function mark(s, terms) {
      var re = new RegExp(
        "(" +
          terms
            .map(function (t) {
              return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            })
            .join("|") +
          ")",
        "gi",
      );
      return s
        .split(re)
        .map(function (part, i) {
          return i % 2 ? "<mark>" + esc(part) + "</mark>" : esc(part);
        })
        .join("");
    }

    function buildIndex() {
      var items = [];
      $$("main section[id], #contact").forEach(function (sec) {
        var h = $("h2, h1", sec);
        var title =
          sec.id === "home"
            ? "Home"
            : sec.id === "contact"
              ? "Contact Us"
              : h
                ? text(h)
                : sec.getAttribute("aria-label") || sec.id;
        var toPage = sec.id === "contact" && !$("#enquiry-form"); // from other pages, go to contact.html
        items.push({
          title: title,
          text: text(sec),
          href: toPage ? "contact.html" : "#" + sec.id,
          type: "Page",
        });
      });
      $$(".service-card h3").forEach(function (h) {
        items.push({
          title: text(h),
          text: "",
          href: "#services",
          type: "Service",
        });
      });
      $$(".news-card").forEach(function (card) {
        var t = $(".news-card-title", card);
        var d = $(".news-date", card);
        if (t)
          items.push({
            title: text(t),
            text: d ? text(d) : "",
            href: "#news",
            type: "News",
          });
      });
      return items;
    }

    function search(q) {
      var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
      var hits = [];
      index.forEach(function (item) {
        var t = item.title.toLowerCase();
        var x = item.text.toLowerCase();
        var score = 0;
        for (var i = 0; i < terms.length; i++) {
          if (t.indexOf(terms[i]) > -1) score += 3;
          else if (x.indexOf(terms[i]) > -1) score += 1;
          else return; // every word must match
        }
        hits.push({ item: item, score: score });
      });
      hits.sort(function (a, b) {
        return b.score - a.score;
      });
      return hits.slice(0, 6).map(function (h) {
        return h.item;
      });
    }

    function snippet(item, terms) {
      if (!item.text) return "";
      var pos = item.text.toLowerCase().indexOf(terms[0]);
      var start = Math.max(0, pos - 40);
      return (
        (start ? "…" : "") +
        item.text.slice(start, start + 130) +
        (item.text.length > start + 130 ? "…" : "")
      );
    }

    function showHint() {
      body.innerHTML =
        '<div class="search-state"><p>Search services, news and pages.</p><div class="search-chips">' +
        ["Services", "About", "News", "Contact"]
          .map(function (w) {
            return (
              '<button type="button" class="search-chip">' + w + "</button>"
            );
          })
          .join("") +
        "</div></div>";
    }

    function render(q, results) {
      if (!results.length) {
        body.innerHTML =
          '<div class="search-state"><p>No results for “' +
          esc(q) +
          "”.</p><p>Try a different word, such as logistics or sustainability.</p></div>";
        return;
      }
      var terms = q.toLowerCase().split(/\s+/).filter(Boolean);
      body.innerHTML =
        '<ul class="search-results">' +
        results
          .map(function (r, i) {
            var snip = snippet(r, terms);
            return (
              '<li><a class="search-result" href="' +
              r.href +
              '" style="--i:' +
              i +
              '">' +
              '<span class="search-result-type">' +
              r.type +
              "</span><strong>" +
              mark(r.title, terms) +
              "</strong>" +
              (snip ? "<small>" + mark(snip, terms) + "</small>" : "") +
              "</a></li>"
            );
          })
          .join("") +
        "</ul>";
    }

    function run() {
      var q = input.value.trim();
      clearTimeout(timer);
      var mine = ++token;
      if (!q) return showHint();
      if (!$(".spinner", body))
        body.innerHTML =
          '<div class="search-state" role="status"><span class="spinner" aria-hidden="true"></span>Searching…</div>';
      timer = window.setTimeout(function () {
        if (mine === token) render(q, search(q));
      }, 450);
    }

    function open() {
      if (modal.open) return;
      if (!index) index = buildIndex();
      input.value = "";
      showHint();
      modal.showModal();
      input.focus();
    }

    function close(focusId) {
      if (!modal.open || modal.classList.contains("is-closing")) return;
      token++;
      clearTimeout(timer);
      function done() {
        modal.classList.remove("is-closing");
        modal.close();
        var target = focusId && document.getElementById(focusId);
        if (target) target.focus({ preventScroll: true }); // dialog.close() would otherwise return focus to the search button
      }
      if (prefersReducedMotion()) return done();
      modal.classList.add("is-closing");
      window.setTimeout(done, 220);
    }

    $$(".btn-search").forEach(function (btn) {
      btn.addEventListener("click", open);
    });
    $(".search-close", modal).addEventListener("click", function () {
      close();
    });
    modal.addEventListener("cancel", function (e) {
      e.preventDefault();
      close();
    }); // Escape
    modal.addEventListener("click", function (e) {
      if (e.target === modal) close();
    }); // backdrop
    input.addEventListener("input", run);
    $(".search-form", modal).addEventListener("submit", function (e) {
      e.preventDefault();
      var first = $(".search-result", body);
      if (first) first.click(); // Enter opens the top result
    });
    body.addEventListener("click", function (e) {
      var chip = e.target.closest(".search-chip");
      if (chip) {
        input.value = chip.textContent;
        input.focus();
        return run();
      }
      var link = e.target.closest(".search-result");
      if (link) close(link.getAttribute("href").slice(1));
    });

    // Ctrl/Cmd+K or "/" opens search from anywhere
    document.addEventListener("keydown", function (e) {
      var typing = /^(input|textarea|select)$/i.test(
        document.activeElement.tagName,
      );
      if (
        (e.key === "k" && (e.ctrlKey || e.metaKey)) ||
        (e.key === "/" && !typing)
      ) {
        e.preventDefault();
        open();
      }
    });
  }

  /* FAQ accordion: one answer open at a time */
  function initFaq() {
    var items = $$(".faq-item");
    items.forEach(function (item) {
      var button = $(".faq-q", item);
      button.addEventListener("click", function () {
        var open = !item.classList.contains("is-open");
        items.forEach(function (other) {
          other.classList.remove("is-open");
          $(".faq-q", other).setAttribute("aria-expanded", "false");
        });
        item.classList.toggle("is-open", open);
        button.setAttribute("aria-expanded", String(open));
      });
    });
  }

  function init() {
    // Enables the CSS reveal animation (content stays visible if JavaScript fails)
    document.documentElement.classList.add("js");

    splitHeroTitles();
    initMobileNav();
    initNavIndicator();
    initHeaderAndActiveLink();
    initSmoothScroll();
    initProducts();
    initEnquiryForm();
    initReveal();
    initBackToTop();
    initFooterYear();
    initHeroSlider();
    initScrollEffects();
    initCountUp();
    initSearch();
    initFaq();
  }

  // Run after the DOM is ready (the script is also loaded with "defer")
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
