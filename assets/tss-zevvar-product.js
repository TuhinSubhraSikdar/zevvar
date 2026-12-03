
/* ZEVVAR — independent product interactions; no theme-specific dependencies */
(() => {
  const init = (root) => {
    if (root.dataset.zvInitialized) return;
    root.dataset.zvInitialized = 'true';

    const $ = (selector) => root.querySelector(selector);
    const $$ = (selector) => [...root.querySelectorAll(selector)];

    // ==========================================
    // PRODUCT IMAGE GALLERY
    // ==========================================

    const slides = $$('[data-zv-slide]');
    const thumbs = $$('[data-zv-thumb]');

    let currentSlide = 0;

    const activate = (index) => {
      if (!slides.length) return;

      currentSlide = (index + slides.length) % slides.length;

      slides.forEach((slide, i) => {
        slide.classList.toggle('is-active', i === currentSlide);
      });

      thumbs.forEach((thumb, i) => {
        thumb.classList.toggle('is-active', i === currentSlide);
        thumb.setAttribute('aria-pressed', String(i === currentSlide));
      });

      const count = $('[data-zv-gallery-count]');

      if (count) {
        count.textContent = `${currentSlide + 1} / ${slides.length}`;
      }

      thumbs[currentSlide]?.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth'
      });
    };

    // Thumbnail navigation
    thumbs.forEach((thumb, i) => {
      thumb.addEventListener('click', () => activate(i));
    });

    // Main gallery navigation
    $('[data-zv-gallery-prev]')?.addEventListener('click', () => {
      activate(currentSlide - 1);
    });

    $('[data-zv-gallery-next]')?.addEventListener('click', () => {
      activate(currentSlide + 1);
    });

    // Thumbnail scrolling
    $$('[data-zv-scroll]').forEach(btn => {
      btn.addEventListener('click', () => {
        $('[data-zv-thumbs]')?.scrollBy({
          top: btn.dataset.zvScroll === 'up' ? -220 : 220,
          behavior: 'smooth'
        });
      });
    });

    // ==========================================
    // RESPONSIVE FULLSCREEN IMAGE GALLERY
    // ==========================================

    const lightbox = $('[data-zv-lightbox]');
    const lightboxImage = $('[data-zv-zoom-image]');
    const stage = $('[data-zv-gallery] .zv-stage');

    if (lightbox && lightboxImage) {

      // Create gallery navigation controls
      const galleryControls = document.createElement('div');

      galleryControls.className = 'zv-lightbox-controls';

      galleryControls.innerHTML = `
        <button type="button" class="zv-lightbox-prev" aria-label="Previous image">‹</button>
        <span class="zv-lightbox-counter"></span>
        <button type="button" class="zv-lightbox-next" aria-label="Next image">›</button>
      `;

      lightbox.appendChild(galleryControls);

      const counter = galleryControls.querySelector('.zv-lightbox-counter');
      const prevButton = galleryControls.querySelector('.zv-lightbox-prev');
      const nextButton = galleryControls.querySelector('.zv-lightbox-next');

      let zoomScale = 1;
      let touchStartX = 0;
      let touchStartY = 0;
      let pinchStartDistance = 0;
      let pinchStartScale = 1;
      let wasPinching = false;

      const isMobile = () =>
        window.matchMedia('(max-width: 780px)').matches;

      // Reset image zoom
      const resetZoom = () => {
        zoomScale = 1;
        lightboxImage.style.transform = 'scale(1)';
        lightboxImage.style.cursor = 'zoom-in';
      };

      // Update fullscreen image and counter
      const renderGallery = () => {
        const image = slides[currentSlide]?.querySelector('img');

        if (!image) return;

        lightboxImage.src = image.currentSrc || image.src;
        lightboxImage.alt = image.alt || 'ZEVVAR product image';

        counter.textContent = `${currentSlide + 1} / ${slides.length}`;

        prevButton.disabled = slides.length <= 1;
        nextButton.disabled = slides.length <= 1;

        resetZoom();
      };

      // Open fullscreen gallery
      const openZoom = (index = currentSlide) => {
        if (!slides.length) return;

        activate(index);
        renderGallery();

        lightbox.hidden = false;
        document.body.style.overflow = 'hidden';
      };

      // Close fullscreen gallery
      const closeZoom = () => {
        lightbox.hidden = true;
        document.body.style.overflow = '';

        resetZoom();
        pinchStartDistance = 0;
        wasPinching = false;
      };

      // Existing zoom button
      $('[data-zv-zoom]')?.addEventListener('click', () => {
        openZoom(currentSlide);
      });

      // Desktop: double-click main product image
      stage?.addEventListener('dblclick', (event) => {
        if (isMobile()) return;

        if (
          event.target.closest(
            '.zv-gallery-heart, .zv-zoom, .zv-mobile-gallery-nav'
          )
        ) return;

        if (event.target.closest('.zv-slide img')) {
          openZoom(currentSlide);
        }
      });

      // Mobile: single tap main product image
      stage?.addEventListener('click', (event) => {
        if (!isMobile()) return;

        if (event.target.closest('.zv-slide img')) {
          openZoom(currentSlide);
        }
      });

      // Previous image
      prevButton.addEventListener('click', () => {
        activate(currentSlide - 1);
        renderGallery();
      });

      // Next image
      nextButton.addEventListener('click', () => {
        activate(currentSlide + 1);
        renderGallery();
      });

      // Close button
      $('[data-zv-close-zoom]')?.addEventListener('click', closeZoom);

      // Close when clicking outside the image
      lightbox.addEventListener('click', (event) => {
        if (event.target === lightbox) {
          closeZoom();
        }
      });

      // Keyboard navigation
      document.addEventListener('keydown', (event) => {
        if (lightbox.hidden) return;

        if (event.key === 'Escape') {
          closeZoom();
        }

        if (event.key === 'ArrowRight') {
          activate(currentSlide + 1);
          renderGallery();
        }

        if (event.key === 'ArrowLeft') {
          activate(currentSlide - 1);
          renderGallery();
        }
      });

      // ==========================================
      // MOBILE SWIPE AND PINCH-TO-ZOOM
      // ==========================================

      lightboxImage.addEventListener('touchstart', (event) => {

        if (event.touches.length === 2) {

          wasPinching = true;

          const dx =
            event.touches[0].clientX - event.touches[1].clientX;

          const dy =
            event.touches[0].clientY - event.touches[1].clientY;

          pinchStartDistance = Math.hypot(dx, dy);
          pinchStartScale = zoomScale;

        } else if (event.touches.length === 1) {

          touchStartX = event.touches[0].clientX;
          touchStartY = event.touches[0].clientY;

        }

      }, { passive: true });

      lightboxImage.addEventListener('touchmove', (event) => {

        if (event.touches.length === 2 && pinchStartDistance) {

          event.preventDefault();

          const dx =
            event.touches[0].clientX - event.touches[1].clientX;

          const dy =
            event.touches[0].clientY - event.touches[1].clientY;

          const distance = Math.hypot(dx, dy);

          zoomScale = Math.min(
            4,
            Math.max(
              1,
              pinchStartScale * distance / pinchStartDistance
            )
          );

          lightboxImage.style.transform = `scale(${zoomScale})`;

        }

      }, { passive: false });

      lightboxImage.addEventListener('touchend', (event) => {

        if (event.touches.length < 2) {
          pinchStartDistance = 0;
        }

        // Ignore swipe navigation after a pinch gesture
        if (wasPinching) {
          if (event.touches.length === 0) {
            wasPinching = false;
          }
          return;
        }

        // Swipe only when image is not zoomed
        if (
          event.changedTouches.length &&
          zoomScale <= 1.05 &&
          event.touches.length === 0
        ) {

          const touch = event.changedTouches[0];

          const deltaX = touch.clientX - touchStartX;
          const deltaY = touch.clientY - touchStartY;

          if (
            Math.abs(deltaX) > 55 &&
            Math.abs(deltaX) > Math.abs(deltaY)
          ) {

            if (deltaX < 0) {
              activate(currentSlide + 1);
            } else {
              activate(currentSlide - 1);
            }

            renderGallery();
          }
        }

      }, { passive: true });

      // Desktop: double-click fullscreen image to zoom
      lightboxImage.addEventListener('dblclick', () => {

        if (isMobile()) return;

        zoomScale = zoomScale > 1 ? 1 : 2;

        lightboxImage.style.transform = `scale(${zoomScale})`;
        lightboxImage.style.cursor =
          zoomScale > 1 ? 'zoom-out' : 'zoom-in';

      });

    }

    // ==========================================
    // WISHLIST
    // ==========================================

    const wishlist = $('[data-zv-wishlist]');
    const wishlistKey = 'zevvar_wishlist_' + location.pathname;

    try {
      if (wishlist && localStorage.getItem(wishlistKey) === '1') {
        wishlist.setAttribute('aria-pressed', 'true');
        wishlist.textContent = '♥';
      }
    } catch (_) {}

    wishlist?.addEventListener('click', () => {

      const saved =
        wishlist.getAttribute('aria-pressed') !== 'true';

      wishlist.setAttribute('aria-pressed', String(saved));
      wishlist.textContent = saved ? '♥' : '♡';

      try {
        localStorage.setItem(wishlistKey, saved ? '1' : '0');
      } catch (_) {}

    });

    // ==========================================
    // PRODUCT VARIANTS
    // ==========================================

    const variants = JSON.parse(
      $('[data-zv-variants]')?.textContent || '[]'
    );

    const form = $('[data-zv-form]');
    const idInput = $('[data-zv-variant-id]');
    const qtyInput = $('[data-zv-quantity]');
    const addButton = $('[data-zv-add]');
    const buyButton = $('[data-zv-buy]');
    const status = $('[data-zv-status]');

    const formatMoney = (cents) => {

      const currency = root.dataset.currency || 'INR';

      try {
        return new Intl.NumberFormat(
          document.documentElement.lang || 'en-IN',
          {
            style: 'currency',
            currency
          }
        ).format(cents / 100);

      } catch (_) {
        return `${currency} ${(cents / 100).toFixed(2)}`;
      }

    };

    let selectedVariant =
      variants.find(v => String(v.id) === idInput?.value) ||
      variants[0];

    const applyVariant = (variant, updateURL = true) => {

      selectedVariant = variant;

      const available = Boolean(variant?.available);

      if (idInput) {
        idInput.value = variant?.id || '';
      }

      if (addButton) {
        addButton.disabled = !available;
      }

      if (buyButton) {
        buyButton.disabled = !available;
      }

      const addLabel = $('[data-zv-add-label]');

      if (addLabel) {
        addLabel.textContent =
          !variant
            ? 'UNAVAILABLE'
            : available
              ? 'ADD TO CART'
              : 'SOLD OUT';
      }

      const price = $('[data-zv-price]');

      if (price && variant) {
        price.textContent = formatMoney(variant.price);
      }

      const compare = $('[data-zv-compare]');

      if (compare) {

        compare.hidden = !(
          variant &&
          variant.compare_at_price > variant.price
        );

        if (!compare.hidden) {
          compare.textContent = formatMoney(
            variant.compare_at_price
          );
        }

      }

      if (qtyInput && variant) {

        const rule = variant.quantity_rule || {
          min: 1,
          increment: 1
        };

        qtyInput.min = rule.min || 1;
        qtyInput.step = rule.increment || 1;

        if (rule.max != null) {
          qtyInput.max = rule.max;
        } else {
          qtyInput.removeAttribute('max');
        }

        qtyInput.value = qtyInput.min;

      }

      // Update gallery when selected variant has featured media
      if (variant?.featured_media?.id) {

        const index = slides.findIndex(
          s =>
            String(s.dataset.mediaId) ===
            String(variant.featured_media.id)
        );

        if (index >= 0) {
          activate(index);
        }

      }

      // Update URL with selected variant
      if (
        updateURL &&
        variant &&
        window.history.replaceState
      ) {

        const url = new URL(location.href);

        url.searchParams.set('variant', variant.id);

        history.replaceState(
          { ...history.state },
          '',
          url
        );

      }

    };

    // Variant option changes
    $$('[data-zv-choice]').forEach(choice => {

      choice.addEventListener('change', () => {

        const choices = $$('[data-zv-option]').map(fieldset => {

          const selected =
            fieldset.querySelector('input:checked');

          const value = selected?.value;

          const display =
            fieldset.querySelector('[data-zv-option-value]');

          if (display) {
            display.textContent = value || '';
          }

          return value;

        });

        const variant = variants.find(v =>
          v.options.every((value, i) => value === choices[i])
        );

        applyVariant(variant);

        if (status) {
          status.textContent = variant
            ? ''
            : 'This combination is unavailable.';
        }

      });

    });

    // ==========================================
    // QUANTITY CONTROLS
    // ==========================================

    const validQty = () => {

      const min = Number(qtyInput?.min || 1);
      const max = Number(qtyInput?.max || Infinity);
      const step = Number(qtyInput?.step || 1);
      const raw = Number(qtyInput?.value || min);

      return Math.min(
        max,
        Math.max(
          min,
          min + Math.round((raw - min) / step) * step
        )
      );

    };

    $('[data-zv-minus]')?.addEventListener('click', () => {

      qtyInput.value = Math.max(
        Number(qtyInput.min || 1),
        validQty() - Number(qtyInput.step || 1)
      );

    });

    $('[data-zv-plus]')?.addEventListener('click', () => {

      qtyInput.value = Math.min(
        Number(qtyInput.max || Infinity),
        validQty() + Number(qtyInput.step || 1)
      );

    });

    qtyInput?.addEventListener('change', () => {
      qtyInput.value = validQty();
    });

    // ==========================================
    // ADD TO CART AND BUY NOW
    // ==========================================

    let busy = false;

    const addToCart = async (goCheckout = false) => {

      if (busy || !selectedVariant?.available) return;

      busy = true;

      if (addButton) {
        addButton.disabled = true;
      }

      if (buyButton) {
        buyButton.disabled = true;
      }

      if (status) {
        status.textContent = 'Adding your jewellery…';
      }

      try {

        const response = await fetch(
          (window.Shopify?.routes?.root || '/') + 'cart/add.js',
          {
            method: 'POST',

            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json'
            },

            body: JSON.stringify({
              items: [{
                id: selectedVariant.id,
                quantity: validQty()
              }]
            })
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.description ||
            data.message ||
            'Unable to add item.'
          );
        }

        if (goCheckout) {

          window.location.assign(
            (window.Shopify?.routes?.root || '/') + 'checkout'
          );

          return;

        }

        if (status) {
          status.textContent = 'Added to your bag!';
        }

        document.dispatchEvent(
          new CustomEvent('cart:refresh', {
            detail: { source: 'zevvar' }
          })
        );

        document.dispatchEvent(
          new CustomEvent('cart:updated', {
            detail: { source: 'zevvar' }
          })
        );

        // Theme-agnostic fallback: open Shopify cart
        window.location.assign(
          root.dataset.cartUrl || '/cart'
        );

      } catch (error) {

        if (status) {
          status.textContent =
            error.message || 'Please try again.';
        }

        busy = false;

        if (addButton) {
          addButton.disabled = false;
        }

        if (buyButton) {
          buyButton.disabled = false;
        }

      }

    };

    form?.addEventListener('submit', (event) => {
      event.preventDefault();
      addToCart(false);
    });

    buyButton?.addEventListener('click', () => {
      addToCart(true);
    });

  };

  // ==========================================
  // PRODUCT STORY TABS
  // ==========================================

  const initTabs = (story) => {

    if (story.dataset.zvTabsInitialized) return;

    story.dataset.zvTabsInitialized = 'true';

    const tabs = [
      ...story.querySelectorAll('[data-zv-tab]')
    ];

    tabs.forEach(tab => {

      tab.addEventListener('click', () => {

        tabs.forEach(t => {

          const active = t === tab;

          t.classList.toggle('is-active', active);

          t.setAttribute(
            'aria-selected',
            String(active)
          );

          const panel = document.getElementById(
            t.getAttribute('aria-controls')
          );

          if (panel) {
            panel.hidden = !active;
          }

        });

      });

    });

  };

  // ==========================================
  // INITIALIZE
  // ==========================================

  const initialize = (scope = document) => {

    scope.querySelectorAll('[data-zv-product]').forEach(init);

    scope.querySelectorAll('.zv-story').forEach(initTabs);

  };

  if (document.readyState === 'loading') {

    document.addEventListener(
      'DOMContentLoaded',
      () => initialize()
    );

  } else {

    initialize();

  }

  // Shopify theme editor support
  document.addEventListener(
    'shopify:section:load',
    (event) => initialize(event.target)
  );

})();
