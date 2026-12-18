/**
 * Nutra Next - Core Interactive Script
 * Progressive enhancement for Navigation, Filtering, TOC Scrollspy, and Inline Forms.
 */

document.addEventListener('DOMContentLoaded', () => {
  const siteHeader = document.querySelector('.site-header');
  const mobileToggle = document.querySelector('.mobile-toggle');
  const mainNav = document.querySelector('.main-nav');

  // ------------------------------------------------------------------------
  // 1. Mobile Navigation Drawer (Accessible & Self-Closing)
  // ------------------------------------------------------------------------
  const closeMobileMenu = () => {
    if (!mobileToggle || !mainNav) return;
    mainNav.classList.remove('active');
    mobileToggle.setAttribute('aria-expanded', 'false');
    mobileToggle.innerHTML = '&#9776;';
  };

  if (mobileToggle && mainNav) {
    mobileToggle.setAttribute('aria-expanded', 'false');

    mobileToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !mainNav.classList.contains('active');
      mainNav.classList.toggle('active', willOpen);
      mobileToggle.setAttribute('aria-expanded', String(willOpen));
      mobileToggle.innerHTML = willOpen ? '&times;' : '&#9776;';
    });

    mainNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        if (window.innerWidth <= 768) closeMobileMenu();
      });
    });

    document.addEventListener('click', (e) => {
      if (mainNav.classList.contains('active') && siteHeader && !siteHeader.contains(e.target)) {
        closeMobileMenu();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mainNav.classList.contains('active')) {
        closeMobileMenu();
        mobileToggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 768 && mainNav.classList.contains('active')) {
        closeMobileMenu();
      }
    });
  }

  // ------------------------------------------------------------------------
  // 2. Smooth Scroll for On-Page Anchor Links
  // ------------------------------------------------------------------------
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const targetId = link.getAttribute('href');
      if (targetId && targetId.length > 1) {
        const targetElement = document.querySelector(targetId);
        if (targetElement) {
          e.preventDefault();
          const headerHeight = siteHeader ? siteHeader.offsetHeight : 72;
          const elementPosition = targetElement.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - headerHeight - 16;

          window.scrollTo({
            top: Math.max(0, offsetPosition),
            behavior: 'smooth'
          });
        }
      }
    });
  });

  // ------------------------------------------------------------------------
  // 3. Blog Post Reading Progress Bar & Active TOC Scrollspy
  // ------------------------------------------------------------------------
  const postBody = document.querySelector('article.post-body');
  const tocLinks = Array.from(document.querySelectorAll('.toc-list a[href^="#"]'));

  if (postBody && tocLinks.length > 0) {
    const progressBar = document.createElement('div');
    progressBar.className = 'reading-progress-bar';
    progressBar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(progressBar);

    const sections = tocLinks
      .map(link => {
        const id = link.getAttribute('href').slice(1);
        const el = document.getElementById(id);
        return el ? { link, el } : null;
      })
      .filter(Boolean);

    const updateReadingState = () => {
      const rect = postBody.getBoundingClientRect();
      const postTop = rect.top + window.pageYOffset;
      const postHeight = postBody.offsetHeight;
      const viewportHeight = window.innerHeight;
      const scrollable = Math.max(1, postHeight - viewportHeight * 0.45);
      const progress = Math.min(100, Math.max(0, ((window.pageYOffset - postTop + 140) / scrollable) * 100));
      progressBar.style.width = `${progress.toFixed(1)}%`;

      const scrollMarker = window.pageYOffset + (siteHeader ? siteHeader.offsetHeight : 80) + 45;
      let activeItem = sections[0];
      for (const item of sections) {
        if (item.el.offsetTop <= scrollMarker) {
          activeItem = item;
        }
      }
      sections.forEach(item => {
        item.link.classList.toggle('toc-active', item === activeItem);
      });
    };

    window.addEventListener('scroll', updateReadingState, { passive: true });
    updateReadingState();
  }

  // ------------------------------------------------------------------------
  // 4. Blog Hub Real-Time Search & Topic/Category Filtering (blog.html)
  // ------------------------------------------------------------------------
  const articleGrid = document.getElementById('blog-article-grid');
  const filterPills = Array.from(document.querySelectorAll('.filter-pill'));
  const searchInput = document.getElementById('blog-search-input');
  const searchBtn = document.getElementById('blog-search-btn');
  const statusBar = document.getElementById('blog-results-status');
  const emptyState = document.getElementById('blog-empty-state');
  const resetBtn = document.getElementById('blog-reset-btn');

  if (articleGrid && filterPills.length > 0) {
    const cards = Array.from(articleGrid.querySelectorAll('.article-card'));
    let activeFilter = 'all';
    let searchQuery = '';

    const normalizeFilter = (raw) => {
      if (!raw) return 'all';
      const val = raw.trim().toLowerCase();
      if (val === 'digestive') return 'digestion';
      return val;
    };

    const setActivePillUI = (filterKey, instant = false) => {
      let matchedPill = false;
      filterPills.forEach(pill => {
        if (instant) pill.style.transition = 'none';
        const pillKey = normalizeFilter(pill.getAttribute('data-filter'));
        const isMatch = pillKey === filterKey;
        if (isMatch) matchedPill = true;
        pill.classList.toggle('btn-primary', isMatch);
        pill.classList.toggle('btn-outline', !isMatch);
        pill.setAttribute('aria-pressed', String(isMatch));
      });
      if (!matchedPill && filterKey === 'all') {
        const allPill = filterPills.find(p => p.getAttribute('data-filter') === 'all');
        if (allPill) {
          allPill.classList.add('btn-primary');
          allPill.classList.remove('btn-outline');
          allPill.setAttribute('aria-pressed', 'true');
        }
      }
      if (instant) {
        // Force style flush cleanly before re-enabling hover transitions
        filterPills.forEach(pill => {
          void pill.offsetWidth;
          pill.style.transition = '';
        });
      }
    };

    const filterLabelMap = {
      all: 'All Topics',
      reviews: 'Product Reviews',
      science: 'Nutrient Science',
      digestion: 'Digestive Health',
      habits: 'Daily Habits',
      foundational: 'Foundational Nutrition'
    };

    const applyFilters = () => {
      let visibleCount = 0;
      const q = searchQuery.trim().toLowerCase();

      cards.forEach(card => {
        const topics = (card.getAttribute('data-topics') || '').toLowerCase().split(/\s+/);
        const matchesTopic = activeFilter === 'all' || topics.includes(activeFilter);
        const cardText = card.textContent.toLowerCase();
        const matchesSearch = !q || cardText.includes(q);

        const isVisible = matchesTopic && matchesSearch;
        card.style.display = isVisible ? '' : 'none';
        if (isVisible) visibleCount++;
      });

      if (statusBar) {
        const topicLabel = filterLabelMap[activeFilter] || activeFilter;
        const noun = visibleCount === 1 ? 'guide' : 'guides';
        if (q && activeFilter !== 'all') {
          statusBar.textContent = `Showing ${visibleCount} ${noun} in "${topicLabel}" matching "${searchQuery.trim()}"`;
        } else if (q) {
          statusBar.textContent = `Showing ${visibleCount} ${noun} matching "${searchQuery.trim()}"`;
        } else if (activeFilter !== 'all') {
          statusBar.textContent = `Showing ${visibleCount} ${noun} in "${topicLabel}"`;
        } else {
          statusBar.textContent = `Showing all ${visibleCount} research ${noun}`;
        }
      }

      if (emptyState) {
        emptyState.style.display = visibleCount === 0 ? 'block' : 'none';
      }
    };

    const params = new URLSearchParams(window.location.search);
    const initialTopic = params.get('cat') || params.get('topic');
    const initialSearch = params.get('q');
    if (initialTopic) {
      activeFilter = normalizeFilter(initialTopic);
    }
    if (initialSearch && searchInput) {
      searchQuery = initialSearch;
      searchInput.value = initialSearch;
    }

    setActivePillUI(activeFilter, true);
    applyFilters();

    filterPills.forEach(pill => {
      pill.addEventListener('click', (e) => {
        e.preventDefault();
        activeFilter = normalizeFilter(pill.getAttribute('data-filter'));
        setActivePillUI(activeFilter);
        applyFilters();

        const url = new URL(window.location.href);
        url.searchParams.delete('topic');
        if (activeFilter === 'all') {
          url.searchParams.delete('cat');
        } else {
          url.searchParams.set('cat', activeFilter);
        }
        window.history.replaceState({}, '', url);
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        searchQuery = searchInput.value;
        applyFilters();
      });

      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          searchQuery = searchInput.value;
          applyFilters();
        }
      });
    }

    if (searchBtn && searchInput) {
      searchBtn.addEventListener('click', (e) => {
        e.preventDefault();
        searchQuery = searchInput.value;
        applyFilters();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        activeFilter = 'all';
        searchQuery = '';
        if (searchInput) searchInput.value = '';
        setActivePillUI('all');
        applyFilters();
        const url = new URL(window.location.href);
        url.searchParams.delete('cat');
        url.searchParams.delete('topic');
        url.searchParams.delete('q');
        window.history.replaceState({}, '', url);
      });
    }
  }

  // ------------------------------------------------------------------------
  // 5. Safe Inline Form Confirmation (No Native alert() Popups)
  // ------------------------------------------------------------------------
  const showFormFeedback = (form, message, isDarkSurface = false) => {
    let feedback = form.nextElementSibling;
    if (!feedback || !feedback.classList.contains('form-feedback-banner')) {
      feedback = document.createElement('div');
      feedback.className = isDarkSurface
        ? 'form-feedback-banner form-feedback-dark'
        : 'form-feedback-banner';
      feedback.setAttribute('role', 'status');
      feedback.setAttribute('aria-live', 'polite');
      form.insertAdjacentElement('afterend', feedback);
    }

    feedback.textContent = '';
    const iconSpan = document.createElement('span');
    iconSpan.className = 'feedback-check';
    iconSpan.setAttribute('aria-hidden', 'true');
    iconSpan.textContent = '\u2713';

    const textSpan = document.createElement('span');
    textSpan.textContent = message;

    feedback.appendChild(iconSpan);
    feedback.appendChild(textSpan);
    feedback.classList.add('visible');
  };

  document.querySelectorAll('.newsletter-form').forEach(form => {
    form.removeAttribute('onsubmit');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = form.querySelector('input[type="email"]');
      const emailVal = emailInput ? emailInput.value.trim() : '';
      if (!emailVal) return;
      showFormFeedback(
        form,
        'Subscribed! Watch your inbox every Thursday for unbiased Nutra Next research.',
        true
      );
      form.reset();
    });
  });

  document.querySelectorAll('.contact-form').forEach(form => {
    form.removeAttribute('onsubmit');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameInput = form.querySelector('#contact-name');
      const senderName = nameInput && nameInput.value.trim() ? nameInput.value.trim() : 'there';
      showFormFeedback(
        form,
        `Thank you, ${senderName}! Your message has been received. Krishna and our team typically respond within 24\u201348 business hours.`,
        false
      );
      form.reset();
    });
  });
});
