const plannerUrlInput = document.getElementById('plannerUrl');
const scanButton = document.getElementById('scanTabs');
const copyButton = document.getElementById('copyJson');
const sendButton = document.getElementById('sendPlanner');
const downloadButton = document.getElementById('downloadJson');
const output = document.getElementById('output');
const statusNode = document.getElementById('status');
const tabCountNode = document.getElementById('tabCount');
const listingCountNode = document.getElementById('listingCount');

let collected = [];

chrome.storage.local.get(['plannerUrl', 'lastCollected'], (stored) => {
  if (stored.plannerUrl) plannerUrlInput.value = stored.plannerUrl;
  if (Array.isArray(stored.lastCollected) && stored.lastCollected.length) {
    collected = stored.lastCollected;
    renderResults(collected, 0);
    setStatus(`Loaded ${collected.length} saved listings from the extension cache.`, false);
  }
});

plannerUrlInput.addEventListener('change', () => {
  chrome.storage.local.set({ plannerUrl: plannerUrlInput.value.trim() });
});

scanButton.addEventListener('click', async () => {
  setStatus('Scanning open Airbnb and VRBO tabs...', false);
  toggleBusy(true);

  try {
    const tabs = await chrome.tabs.query({
      url: ['https://*.airbnb.com/*', 'https://*.vrbo.com/*'],
    });

    tabCountNode.textContent = String(tabs.length);

    if (!tabs.length) {
      collected = [];
      renderResults(collected, 0);
      setStatus('No matching Airbnb or VRBO tabs are open.', true);
      return;
    }

    const results = [];
    for (const tab of tabs) {
      if (!tab.id) continue;

      try {
        const [injection] = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: scrapeListingsFromPage,
        });

        const items = Array.isArray(injection?.result) ? injection.result : [];
        results.push(...items);
      } catch (error) {
        console.warn('Tab scan failed', tab.url, error);
      }
    }

    collected = dedupeListings(results);
    chrome.storage.local.set({ lastCollected: collected });
    renderResults(collected, tabs.length);
    setStatus(`Scanned ${tabs.length} tab(s) and found ${collected.length} unique listing(s).`, false);
  } catch (error) {
    setStatus(`Scan failed: ${error.message}`, true);
  } finally {
    toggleBusy(false);
  }
});

copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(JSON.stringify(collected, null, 2));
    setStatus(`Copied ${collected.length} listing(s) to the clipboard.`, false);
  } catch (error) {
    setStatus(`Clipboard copy failed: ${error.message}`, true);
  }
});

sendButton.addEventListener('click', async () => {
  const endpoint = plannerUrlInput.value.trim();
  if (!endpoint) {
    setStatus('Planner endpoint is empty.', true);
    return;
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(collected, null, 2),
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    setStatus(`Sent ${collected.length} listing(s) to the planner repo mirror.`, false);
  } catch (error) {
    setStatus(`Planner sync failed: ${error.message}`, true);
  }
});

downloadButton.addEventListener('click', async () => {
  const blob = new Blob([JSON.stringify(collected, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);

  try {
    await chrome.downloads.download({
      url,
      filename: 'washington-stays/open-tabs-listings.json',
      saveAs: true,
    });
    setStatus(`Downloaded ${collected.length} listing(s) as JSON.`, false);
  } catch (error) {
    setStatus(`Download failed: ${error.message}`, true);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
});

function renderResults(items, tabCount) {
  output.value = JSON.stringify(items, null, 2);
  listingCountNode.textContent = String(items.length);
  if (tabCount) tabCountNode.textContent = String(tabCount);

  const disabled = items.length === 0;
  copyButton.disabled = disabled;
  sendButton.disabled = disabled;
  downloadButton.disabled = disabled;
}

function toggleBusy(isBusy) {
  scanButton.disabled = isBusy;
}

function setStatus(message, isError) {
  statusNode.textContent = message;
  statusNode.style.color = isError ? '#b85c38' : '#4a6741';
}

function dedupeListings(items) {
  const seen = new Set();
  return items.filter((item) => {
    const key = `${item.url || ''}::${item.title || ''}::${item.price || ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function scrapeListingsFromPage() {
  const GENERIC_TITLES = new Set([
    '',
    'airbnb',
    'guest favorite',
    'superhost',
    'untitled stay',
  ]);

  const text = (element) =>
    (element && element.textContent ? element.textContent : '')
      .replace(/\s+/g, ' ')
      .trim();

  const abs = (url) => {
    try {
      return new URL(url, location.href).href;
    } catch {
      return url || '';
    }
  };

  const cleanRating = (value) => {
    const match = String(value || '').match(/[0-9]+(?:\.[0-9]+)?/);
    return match ? match[0] : String(value || '');
  };

  const isLikelyListingImage = (url) => {
    const value = String(url || '');
    if (!value) return false;
    if (!/airbnb|vrbo|expediagroup|muscache/i.test(value)) return false;
    if (
      /AirbnbPlatformAssets-Review-AI-Synthesis|\/user\/|avatar|profile|icon|logo|map|badge|laurel/i.test(
        value,
      )
    ) {
      return false;
    }
    return true;
  };

  const normalizeImageUrl = (value) => {
    const url = abs(value);
    if (!url) return '';
    if (!isLikelyListingImage(url)) return '';
    return url;
  };

  const collectGalleryImages = () => {
    const gallerySelectors = [
      '[data-section-id="PHOTO_TOUR_SCROLLABLE"] img',
      '[data-testid="photo-viewer-sheet"] img',
      '[data-plugin-in-point-id="PHOTO_TOUR"] img',
      '[data-stid="hero-image"] img',
      '[data-stid*="gallery"] img',
      'picture img',
      'img[data-original-uri]',
      'img',
    ];

    const urls = gallerySelectors.flatMap((selector) =>
      Array.from(document.querySelectorAll(selector)).map((img) =>
        normalizeImageUrl(
          img.currentSrc ||
            img.src ||
            img.getAttribute('src') ||
            img.getAttribute('data-original-uri') ||
            '',
        ),
      ),
    ).filter(Boolean);

    const seen = new Set();
    return urls.filter((url) => {
      if (seen.has(url)) return false;
      seen.add(url);
      return true;
    }).slice(0, 12);
  };

  const normalizeTitle = (value) => {
    return String(value || '')
      .replace(/^guest favorite/i, '')
      .replace(/^superhost/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  };

  const firstUseful = (...values) => {
    for (const value of values) {
      const cleaned = normalizeTitle(value);
      if (!GENERIC_TITLES.has(cleaned.toLowerCase())) return cleaned;
    }
    return '';
  };

  const validListingUrl = (url) => {
    if (!url) return false;
    if (url === 'https://www.airbnb.com/' || url === 'https://www.airbnb.com') return false;
    if (/\/reviews(\?|$)/.test(url)) return false;
    if (/\/wishlists(\?|$)/.test(url)) return false;
    return true;
  };

  const source = location.hostname.includes('airbnb')
    ? 'airbnb'
    : location.hostname.includes('vrbo')
      ? 'vrbo'
      : 'other';

  if (source === 'other') return [];

  const items = [];

  if (source === 'airbnb') {
    const cards = Array.from(document.querySelectorAll('a[href*="/rooms/"]')).filter(
      (anchor) => anchor.querySelector('img'),
    );
    const seen = new Set();

    cards.forEach((anchor) => {
      const href = abs(anchor.getAttribute('href'));
      if (!validListingUrl(href) || seen.has(href)) return;
      seen.add(href);

      const card =
        anchor.closest('div[itemprop="itemListElement"]') ||
        anchor.closest('[data-testid="card-container"]') ||
        anchor.parentElement;

      const title = firstUseful(
        text(anchor.querySelector('[data-testid="listing-card-title"]')),
        text(card && card.querySelector('[data-testid="listing-card-title"]')),
        (anchor.querySelector('img') || {}).alt || '',
        text(anchor.querySelector('h3')),
        text(card && card.querySelector('h3')),
        text(card && card.querySelector('div[aria-hidden="true"]')),
      );

      if (!title) return;

      items.push({
        title,
        price:
          text(card && card.querySelector('[data-testid="price-availability-row"]')) ||
          text(card && card.querySelector('[data-testid="price"]')),
        rating: cleanRating(
          ((card && card.querySelector('[aria-label*="rating"]')) || {}).getAttribute?.(
            'aria-label',
          ) || text(card && card.querySelector('[aria-label*="rating"]')),
        ),
        photo: normalizeImageUrl((anchor.querySelector('img') || {}).src || ''),
        photos: [normalizeImageUrl((anchor.querySelector('img') || {}).src || '')].filter(Boolean),
        guests:
          text(card && card.querySelector('[data-testid="listing-card-subtitle"]')) ||
          text(card && card.querySelector('[data-testid="listing-card-description"]')),
        locationHint:
          text(card && card.querySelector('[data-testid="listing-card-subtitle"]')) ||
          text(card && card.querySelector('[data-testid="listing-card-name"]')),
        url: href,
        source: 'airbnb',
      });
    });

    if (!items.length) {
      const detailUrl = location.href;
      if (!validListingUrl(detailUrl)) return items;

      const detailTitle = firstUseful(
        (document.querySelector('img[data-original-uri]') || document.querySelector('picture img') || {})
          .alt || '',
        text(document.querySelector('h1')),
        document.title.split(' -')[0].split('|')[0].trim(),
      );

      if (!detailTitle) return items;

      items.push({
        title: detailTitle,
        price:
          (document.querySelector('[data-section-id="BOOK_IT_SIDEBAR"] span span') || {})
            .textContent || '',
        rating: cleanRating(
          (document.querySelector('[role="img"][aria-label*="rating"]') || {}).ariaLabel || '',
        ),
        photo: normalizeImageUrl(
          (document.querySelector('img[data-original-uri]') ||
            document.querySelector('picture img') ||
            {}).src || '',
        ),
        photos: collectGalleryImages(),
        guests:
          ((document.querySelector('meta[name="description"]') || {}).content || '').slice(
            0,
            120,
          ),
        locationHint: text(document.querySelector('h1')),
        url: detailUrl,
        source: 'airbnb',
      });
    }
  }

  if (source === 'vrbo') {
    const cards = Array.from(
      document.querySelectorAll('a[href*="/vacation-rental/"], a[href*="/pdp/"]'),
    ).filter((anchor) => anchor.querySelector('img'));
    const seen = new Set();

    cards.forEach((anchor) => {
      const href = abs(anchor.getAttribute('href'));
      if (!validListingUrl(href) || seen.has(href)) return;
      seen.add(href);

      const card = anchor.closest('article') || anchor.closest('div');
      const title = firstUseful(
        text(card && card.querySelector('[data-stid*="content-hotel-title"]')),
        text(anchor.querySelector('h3')),
        (anchor.querySelector('img') || {}).alt || '',
        text(anchor),
      );

      if (!title) return;

      items.push({
        title,
        price:
          text(card && card.querySelector('[data-stid="content-hotel-lead-price"]')) ||
          text(card && card.querySelector('[data-stid*="price"]')),
        rating: cleanRating(text(card && card.querySelector('[data-stid*="review"]'))),
        photo: normalizeImageUrl((anchor.querySelector('img') || {}).src || ''),
        photos: [normalizeImageUrl((anchor.querySelector('img') || {}).src || '')].filter(Boolean),
        guests:
          text(card && card.querySelector('[data-stid*="content-hotel-summary"]')) ||
          text(card && card.querySelector('[data-stid*="summary"]')),
        locationHint:
          text(card && card.querySelector('[data-stid*="content-hotel-neighborhood"]')) ||
          text(card && card.querySelector('[data-stid*="summary"]')),
        url: href,
        source: 'vrbo',
      });
    });

    if (!items.length) {
      const detailTitle = firstUseful(
        text(document.querySelector('h1')),
        (document.querySelector('[data-stid="hero-image"] img') || {}).alt || '',
        document.title.split(' -')[0].split('|')[0].trim(),
      );
      if (!detailTitle) return items;

      items.push({
        title: detailTitle,
        price:
          (document.querySelector('[data-stid="content-hotel-lead-price"]') || {})
            .textContent || '',
        rating: '',
        photo: normalizeImageUrl((document.querySelector('[data-stid="hero-image"] img') || {}).src || ''),
        photos: collectGalleryImages(),
        guests: '',
        locationHint: text(document.querySelector('h1')),
        url: location.href,
        source: 'vrbo',
      });
    }
  }

  return items;
}
