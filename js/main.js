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
  // 5. Dual Form Delivery (Option A: Web3Forms Email + Option B: Google Sheets)
  // ------------------------------------------------------------------------
  // Runs BOTH Option A and Option B simultaneously whenever configured:
  //   Option A (Email Inbox): Paste your free Web3Forms Access Key (https://web3forms.com)
  //   Option B (Google Sheets): Paste your deployed Google Apps Script Web App URL
  //   (See scripts/google-sheets-webhook.gs for the copy-paste Google Sheet script)
  const FORM_CONFIG = {
    web3FormsKey: '155eb84a-d612-490e-bd83-083ee0e99f58',
    googleSheetUrl: 'https://script.google.com/macros/s/AKfycbz4aApV4V7i-ihb9fI4ludK_EbnLrZ7hQ8eIfkCER8hr5xdeHLB1pBw_-9aI3QEhVfMWg/exec',
    contactWebhookUrl: '',
    newsletterWebhookUrl: ''
  };

  const showFormFeedback = (form, message, { isDarkSurface = false, isError = false } = {}) => {
    let feedback = form.nextElementSibling;
    if (!feedback || !feedback.classList.contains('form-feedback-banner')) {
      feedback = document.createElement('div');
      feedback.setAttribute('role', 'status');
      feedback.setAttribute('aria-live', 'polite');
      form.insertAdjacentElement('afterend', feedback);
    }

    feedback.className = 'form-feedback-banner visible';
    if (isDarkSurface && !isError) feedback.classList.add('form-feedback-dark');
    if (isError) feedback.classList.add('form-feedback-error');

    feedback.textContent = '';
    const iconSpan = document.createElement('span');
    iconSpan.className = 'feedback-check';
    iconSpan.setAttribute('aria-hidden', 'true');
    iconSpan.textContent = isError ? '!' : '\u2713';

    const textSpan = document.createElement('span');
    textSpan.textContent = message;

    feedback.appendChild(iconSpan);
    feedback.appendChild(textSpan);
  };

  const submitFormPayload = async (form, payload, customWebhookUrl, successMsg, isDarkSurface) => {
    const submitBtn = form.querySelector('button[type="submit"]');
    const origBtnText = submitBtn ? submitBtn.textContent : '';

    const hasWeb3Forms = Boolean(FORM_CONFIG.web3FormsKey && FORM_CONFIG.web3FormsKey.trim());
    const sheetUrl = FORM_CONFIG.googleSheetUrl && FORM_CONFIG.googleSheetUrl.trim();
    const webhookUrl = customWebhookUrl && customWebhookUrl.trim();

    if (!hasWeb3Forms && !sheetUrl && !webhookUrl) {
      // Preview mode until Option A (Web3Forms Key) and/or Option B (Google Sheet URL) are pasted above
      console.info('[Nutra Next Form Preview - Add web3FormsKey & googleSheetUrl in js/main.js]', payload);
      showFormFeedback(form, successMsg, { isDarkSurface });
      form.reset();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';
    }

    const tasks = [];

    // Option A: Web3Forms -> Delivers formatted email directly to your inbox
    if (hasWeb3Forms) {
      tasks.push(
        fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: FORM_CONFIG.web3FormsKey.trim(),
            botcheck: false,
            ...payload
          })
        }).then(async (res) => {
          const data = await res.json().catch(() => ({}));
          if (!res.ok || data.success === false) {
            throw new Error(data.message || 'Web3Forms submission failed');
          }
          return data;
        })
      );
    }

    // Option B1: Google Apps Script -> Appends row into Google Sheet (no CORS preflight issues)
    if (sheetUrl) {
      tasks.push(
        fetch(sheetUrl, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        })
      );
    }

    // Option B2 (Optional): Formspree or custom JSON endpoint
    if (webhookUrl) {
      tasks.push(
        fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        }).then((res) => {
          if (!res.ok) throw new Error('Webhook submission failed');
          return res;
        })
      );
    }

    try {
      const results = await Promise.allSettled(tasks);
      const anySucceeded = results.some((r) => r.status === 'fulfilled');
      const failures = results.filter((r) => r.status === 'rejected');

      if (!anySucceeded) {
        throw failures[0].reason;
      }
      if (failures.length > 0) {
        console.warn('[Nutra Next Partial Form Warning]', failures.map((f) => f.reason));
      }

      showFormFeedback(form, successMsg, { isDarkSurface });
      form.reset();
    } catch (err) {
      console.error('[Nutra Next Form Error]', err);
      showFormFeedback(
        form,
        'Could not send right now. Please try again or email us directly at contact@nutranext.co.in.',
        { isDarkSurface, isError: true }
      );
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origBtnText;
      }
    }
  };

  document.querySelectorAll('.newsletter-form').forEach(form => {
    form.removeAttribute('onsubmit');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = form.querySelector('input[type="email"]');
      const emailVal = emailInput ? emailInput.value.trim() : '';
      if (!emailVal) return;

      submitFormPayload(
        form,
        {
          from_name: 'Nutra Next Newsletter',
          subject: 'New Nutra Next Newsletter Subscriber',
          replyto: emailVal,
          form_type: 'Newsletter Subscription',
          name: 'Newsletter Subscriber',
          email: emailVal,
          message: `Weekly Nutra Next digest subscription request from ${emailVal} (Page: ${window.location.pathname || '/'})`,
          source_page: window.location.pathname || '/'
        },
        FORM_CONFIG.newsletterWebhookUrl,
        'Subscribed! Watch your inbox every Thursday for unbiased Nutra Next research.',
        true
      );
    });
  });

  document.querySelectorAll('.contact-form').forEach(form => {
    form.removeAttribute('onsubmit');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameInput = form.querySelector('#contact-name');
      const emailInput = form.querySelector('#contact-email');
      const subjectInput = form.querySelector('#contact-subject');
      const messageInput = form.querySelector('#contact-message');

      const senderName = nameInput && nameInput.value.trim() ? nameInput.value.trim() : 'Visitor';
      const senderEmail = emailInput ? emailInput.value.trim() : '';
      const selectedSubject = subjectInput ? subjectInput.value : 'General Inquiry';

      submitFormPayload(
        form,
        {
          from_name: 'Nutra Next Contact Form',
          subject: `[Nutra Next] ${selectedSubject}`,
          replyto: senderEmail,
          form_type: 'Contact Form Message',
          name: senderName,
          email: senderEmail,
          topic: selectedSubject,
          message: messageInput ? messageInput.value.trim() : '',
          source_page: window.location.pathname
        },
        FORM_CONFIG.contactWebhookUrl,
        `Thank you, ${senderName}! Your message has been received. Krishna and our team typically respond within 24\u201348 business hours.`,
        false
      );
    });
  });
});
