import { useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from './supabaseClient';

const LISTINGS_KEY = 'wa-trips-listings';
const PHOTOS_KEY = 'wa-trips-photos';
const VOTES_KEY = 'wa-trips-votes';
const DATE_VOTES_KEY = 'wa-trips-date-votes';

const bookmarkletCode = `javascript:void(function(){try{var host=location.hostname,src=host.includes('airbnb')?'airbnb':host.includes('vrbo')?'vrbo':'other';if(src==='other'){alert('Open an Airbnb or VRBO search/listing page first.');return;}var text=function(el){return(el&&el.textContent||'').replace(/\\s+/g,' ').trim();};var abs=function(url){try{return new URL(url,location.href).href;}catch(e){return url||'';}};var cleanRating=function(v){var m=(v||'').match(/[0-9]+(?:\\.[0-9]+)?/);return m?m[0]:v||'';};var items=[];if(src==='airbnb'){var cards=[].slice.call(document.querySelectorAll('a[href*=\"/rooms/\"]')).filter(function(a){return a.querySelector('img');});var seen={};cards.forEach(function(a){var href=abs(a.getAttribute('href'));if(!href||seen[href])return;seen[href]=1;var card=a.closest('div[itemprop=\"itemListElement\"]')||a.closest('[data-testid=\"card-container\"]')||a.parentElement;var img=(a.querySelector('img')||{}).src||'';var title=text(a.querySelector('[data-testid=\"listing-card-title\"]'))||text(card&&card.querySelector('div[aria-hidden=\"true\"]'))||text(a);var price=text(card&&card.querySelector('[data-testid=\"price-availability-row\"]'))||text(card&&card.querySelector('[data-testid=\"price\"]'));var rating=cleanRating((card&&card.querySelector('[aria-label*=\"rating\"]')||{}).getAttribute&&((card.querySelector('[aria-label*=\"rating\"]')||{}).getAttribute('aria-label'))||text(card&&card.querySelector('[aria-label*=\"rating\"]')));var guests=text(card&&card.querySelector('[data-testid=\"listing-card-subtitle\"]'))||text(card&&card.querySelector('[data-testid=\"listing-card-description\"]'));items.push({title:title||'Untitled stay',price:price,rating:rating,photo:img,guests:guests.substring(0,120),url:href,source:'airbnb'});});if(!items.length){var p=(document.querySelector('[data-section-id=\"BOOK_IT_SIDEBAR\"] span span')||{}).textContent||'';var r=(document.querySelector('[role=\"img\"][aria-label*=\"rating\"]')||{}).ariaLabel||'';var img=(document.querySelector('img[data-original-uri]')||document.querySelector('picture img')||{}).src||'';var g=(document.querySelector('meta[name=\"description\"]')||{}).content||'';items=[{title:document.title.split(' -')[0].split('|')[0].trim(),price:p,rating:cleanRating(r),photo:img,guests:g.substring(0,120),url:location.href,source:'airbnb'}];}}else if(src==='vrbo'){var links=[].slice.call(document.querySelectorAll('a[href*=\"/vacation-rental/\"]')).filter(function(a){return a.querySelector('img');});var seenVrbo={};links.forEach(function(a){var href=abs(a.getAttribute('href'));if(!href||seenVrbo[href])return;seenVrbo[href]=1;var card=a.closest('article')||a.closest('div');var img=(a.querySelector('img')||{}).src||'';var title=text(card&&card.querySelector('[data-stid*=\"content-hotel-title\"]'))||text(a.querySelector('h3'))||text(a);var price=text(card&&card.querySelector('[data-stid=\"content-hotel-lead-price\"]'))||text(card&&card.querySelector('[data-stid*=\"price\"]'));var rating=cleanRating(text(card&&card.querySelector('[data-stid*=\"review\"]')));var guests=text(card&&card.querySelector('[data-stid*=\"content-hotel-summary\"]'))||text(card&&card.querySelector('[data-stid*=\"summary\"]'));items.push({title:title||'Untitled stay',price:price,rating:rating,photo:img,guests:guests.substring(0,120),url:href,source:'vrbo'});});if(!items.length){var vp=(document.querySelector('[data-stid=\"content-hotel-lead-price\"]')||{}).textContent||'';var vimg=(document.querySelector('[data-stid=\"hero-image\"] img')||{}).src||'';items=[{title:document.title.split(' -')[0].split('|')[0].trim(),price:vp,rating:'',photo:vimg,guests:'',url:location.href,source:'vrbo'}];}}navigator.clipboard.writeText(JSON.stringify(items.length===1?items[0]:items,null,2));alert((items.length===1?'Listing':'Listings')+' copied! Paste '+items.length+' item'+(items.length===1?'':'s')+' into your trip planner.');}catch(e){alert('Could not extract listings. Try the manual form instead.');}})()`;

const tabs = ['Destinations', 'Compare', 'Saved Stays'];

const destinations = [
  {
    id: 'leavenworth',
    number: '01',
    region: 'Central Cascades · ~2 hrs from Seattle',
    name: 'Leavenworth & Icicle Creek',
    tagline: 'Bouldering paradise with alpine everything',
    accent: '#3a6f9e',
    fallback:
      'linear-gradient(135deg, #1a3a5c 0%, #2e6b9e 40%, #5a9dcf 100%)',
    imageQuery: 'icicle+creek+cascade+mountains',
    heroImage:
      'https://images.unsplash.com/photo-1757005550588-8e11852471d7?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1600',
    gallery: [
      {
        label: 'Granite bouldering',
        image:
          'https://images.unsplash.com/photo-1767850815964-cf6423b9a5dc?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1200',
      },
      {
        label: 'Alpine soak energy',
        image:
          'https://images.unsplash.com/photo-1759167940461-e02a64373a70?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1200',
      },
      {
        label: 'Enchantments backdrop',
        image:
          'https://images.unsplash.com/photo-1739133302084-fc2a3621467a?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1200',
      },
    ],
    topPick: true,
    description:
      "If climbing is the top priority, this is the spot. Icicle Creek canyon is packed with granite boulders at every grade. Scenic Hot Springs (30 min west near Stevens Pass) has hillside pools at 108–115°F — reservation required. The Bavarian village has legit breweries, restaurants, and wine tasting. River tubing on the Wenatchee is the perfect Saturday wind-down.",
    whatsThere: [
      '🧗 Icicle Creek granite bouldering (all grades, tons of problems)',
      '♨️ Scenic Hot Springs (108–115°F, 30 min west, reservation + 2mi hike)',
      '💧 Icicle Gorge Trail (easy 4.2mi loop along river)',
      '🏔️ Enchantments area alpine lake hikes',
      '🍺 Icicle Brewing, wine tasting rooms, Bavarian restaurants',
      '🛶 Wenatchee River tubing & Class II-IV rafting',
    ],
    weekend: {
      friday: [
        '2hr drive from Seattle via US-2',
        'Check into cabin or chalet',
        'Walk the village for dinner and a stein',
      ],
      saturday: [
        'Morning: Icicle Creek bouldering session',
        'Afternoon: Wenatchee tubing or Scenic Hot Springs soak',
        'Evening: Dinner in town and village stroll',
      ],
      sunday: [
        'Morning: Icicle Gorge Trail or Waterfront Park loop',
        'Pack up and grab coffee at Argonaut',
        'Drive home by noon',
      ],
    },
    scores: {
      Caves: 1,
      'Hot Springs': 4,
      Waterfalls: 4,
      Climbing: 5,
      'Food/Drink': 5,
      'Cabin Vibe': 5,
    },
    meta: {
      Drive: '2 hrs',
      'Best For': 'Climbing + town vibes',
      Airbnb: 'Excellent (chalets & cabins)',
    },
  },
  {
    id: 'st-helens',
    number: '02',
    region: 'Southwest Washington · ~3 hrs from Seattle',
    name: 'Mt. St. Helens South Side',
    tagline: 'Return to familiar ground with new adventures',
    accent: '#a04830',
    fallback:
      'linear-gradient(135deg, #4a1a1a 0%, #8b3a2a 40%, #c46b4a 100%)',
    imageQuery: 'mount+st+helens+volcano+forest',
    heroImage:
      'https://images.unsplash.com/photo-1745387443346-66f849f0a0cc?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1600',
    gallery: [
      {
        label: 'Lava tube interiors',
        image:
          'https://images.unsplash.com/photo-1760875196897-950d8ce117ec?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1200',
      },
      {
        label: 'Volcanic waterfall mood',
        image:
          'https://images.unsplash.com/photo-1745443883896-f1d55b0f8345?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1200',
      },
      {
        label: 'Monument skyline',
        image:
          'https://images.unsplash.com/photo-1745387443397-b446b4b91232?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1200',
      },
    ],
    description:
      "You already know this zone works — you did Ape Caves last June. But there's way more here. Lava Canyon has volcanic waterfalls unlike anything else in the state. Guler Ice Cave near Trout Lake has year-round ice formations in a 650-ft lava tube, no permits needed. June Lake is a family-friendly gem. Lodging is limited to cabins around Cougar and Yale Lake — remote and quiet. The trade-off: no hot springs nearby, and very limited food options (you're cooking at the cabin).",
    whatsThere: [
      '🕳️ Ape Caves, Guler Ice Cave, and advanced Falls Creek Cave',
      '💧 Lava Canyon trail with volcanic waterfalls',
      '🏔️ June Lake hike for a mixed-ability group',
      '🧗 Mt. St. Helens summit scramble (permit reqd Jul–Sep)',
      '🛶 Yale Lake and Merrill Lake paddling or swims',
      '🍳 Lone Fir Café and cabin cooking are the real food plan',
    ],
    weekend: {
      friday: [
        '3hr drive via I-5 south to Cougar',
        'Check into remote cabin near Yale Lake',
        'Arrive stocked after a grocery stop in Woodland',
      ],
      saturday: [
        'Morning: Ape Caves timed entry or Guler Ice Cave',
        'Afternoon: Lava Canyon trail or June Lake and a swim',
        'Evening: Cook at the cabin, fire pit, stars',
      ],
      sunday: [
        'Morning: Butte Camp trail or a slow start',
        'Pack up and stop at Lewis River Falls',
        'Drive home in about 3 hours',
      ],
    },
    scores: {
      Caves: 5,
      'Hot Springs': 1,
      Waterfalls: 4,
      Climbing: 3,
      'Food/Drink': 1,
      'Cabin Vibe': 4,
    },
    meta: {
      Drive: '3 hrs',
      'Best For': 'Caves + volcanic terrain',
      Airbnb: 'Good (remote cabins)',
    },
  },
  {
    id: 'index-skykomish',
    number: '03',
    region: 'Skykomish River Valley · ~1–1.5 hrs from Seattle',
    name: 'Index, Skykomish & Gold Bar',
    tagline: 'World-class climbing meets turquoise river vibes',
    accent: '#4a6741',
    fallback:
      'linear-gradient(135deg, #2d5016 0%, #4a7c32 40%, #6b8f5e 100%)',
    imageQuery: 'skykomish+river+mountains+washington',
    heroImage:
      'https://images.unsplash.com/photo-1749995410561-da45dad2a0dd?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1600',
    gallery: [
      {
        label: 'Index granite climbing',
        image:
          'https://images.unsplash.com/photo-1692610358722-59e43047e97b?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1200',
      },
      {
        label: 'Wallace Falls',
        image:
          'https://images.unsplash.com/photo-1745443883896-f1d55b0f8345?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1200',
      },
      {
        label: 'River canyon day',
        image:
          'https://images.unsplash.com/photo-1758949868720-a9f1ef0bb3a8?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1200',
      },
    ],
    description:
      "Almost too close for a getaway — but the Skykomish valley punches way above its weight. Index Town Walls offer world-class granite bouldering and multi-pitch trad climbing. The Skykomish River has turquoise swimming holes and Class III-IV whitewater rafting. Wallace Falls is one of the best waterfall hikes near Seattle. Pair it with Goldmyer Hot Springs if you win the lottery (literally — it's a reservation lottery months in advance, 5mi hike each way, 4WD required). River cabin Airbnbs with hot tubs are surprisingly plentiful.",
    whatsThere: [
      '🧗 Index Town Walls granite bouldering and trad',
      '♨️ Goldmyer Hot Springs by lottery reservation',
      '💧 Wallace Falls, Eagle Falls, and Deception Falls',
      '🏊 Big Eddy and Index bridge swimming holes',
      '🛶 Class III-IV whitewater rafting with outfitters',
      '🏔️ Beckler Peak, Barclay Lake, and Heybrook Lookout',
    ],
    weekend: {
      friday: [
        '1–1.5hr drive via US-2',
        'Check into riverside cabin near Gold Bar or Skykomish',
        'Dinner at Cascadia Café or bakery stop en route',
      ],
      saturday: [
        'Morning: Index bouldering or whitewater rafting',
        'Afternoon: Wallace Falls, swim holes, or Goldmyer day',
        'Evening: BBQ, hot tub, river sounds back at the cabin',
      ],
      sunday: [
        'Morning: Deception Falls or Heybrook Lookout',
        'Pack up and coffee stop in Monroe',
        'Drive home before lunch',
      ],
    },
    scores: {
      Caves: 3,
      'Hot Springs': 5,
      Waterfalls: 5,
      Climbing: 5,
      'Food/Drink': 2,
      'Cabin Vibe': 4,
    },
    hotSpringNote: 'Goldmyer requires a lottery reservation months in advance.',
    meta: {
      Drive: '1–1.5 hrs',
      'Best For': 'Climbing + river days',
      Airbnb: 'Good (riverside cabins with hot tubs)',
    },
  },
  {
    id: 'bellingham',
    number: '04',
    region: 'Northwest Washington · ~1.5–2 hrs from Seattle',
    name: 'Bellingham & Chuckanut',
    tagline: 'Where the Cascades meet the sea',
    accent: '#2a6a6a',
    fallback:
      'linear-gradient(135deg, #1a3040 0%, #2a5a6a 40%, #4a8a8a 100%)',
    imageQuery: 'chuckanut+drive+bellingham+bay',
    heroImage:
      'https://images.unsplash.com/photo-1654708408787-9ba321f55b6f?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1600',
    gallery: [
      {
        label: 'Chuckanut sunset',
        image:
          'https://images.unsplash.com/photo-1755288225807-6d4209c985d9?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1200',
      },
      {
        label: 'Whatcom Falls woods',
        image:
          'https://images.unsplash.com/photo-1504200535889-8d3af8972cc3?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1200',
      },
      {
        label: 'Beach cove afternoon',
        image:
          'https://images.unsplash.com/photo-1654708408787-9ba321f55b6f?auto=format&fit=crop&fm=jpg&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&ixlib=rb-4.1.0&q=80&w=1200',
      },
    ],
    description:
      "A completely different flavor from the other three. Bellingham's Chuckanut Drive is the only place the Cascades meet the Salish Sea, creating beachside sandstone bouldering at Larrabee State Park — wave-sculpted holds and pocketed huecos unlike any rock in the state. Oyster Dome is one of the best viewpoint hikes in Western WA. The town itself has arguably the best food and craft beer scene outside Seattle. No caves or hot springs, but the coast-meets-mountains vibe and excellent Airbnbs on Chuckanut Drive make this a strong wildcard.",
    whatsThere: [
      '🧗 Larrabee beachside sandstone bouldering',
      '🥾 Oyster Dome views across the Sound and islands',
      '💧 Chuckanut Falls, Fragrance Lake, and Whatcom Falls Park',
      '🏖️ Clayton Beach tide pools and formations',
      '🍺 Aslan, Boundary Bay, and the strongest food scene here',
      '🌊 Kayaking, whale watching, and scenic Chuckanut cruising',
    ],
    weekend: {
      friday: [
        '1.5–2hr drive north via I-5',
        'Check into Chuckanut Drive cabin or Fairhaven stay',
        'Dinner in Fairhaven and evening walk',
      ],
      saturday: [
        'Morning: Larrabee bouldering or Oyster Dome hike',
        'Afternoon: Clayton Beach, Fragrance Lake, and beer stop',
        'Evening: Sunset dinner and Bellingham waterfront',
      ],
      sunday: [
        'Morning: Whatcom Falls Park and pastries',
        'Pack up and cruise Chuckanut Drive south',
        'Drive home in under 2 hours',
      ],
    },
    scores: {
      Caves: 0,
      'Hot Springs': 0,
      Waterfalls: 3,
      Climbing: 4,
      'Food/Drink': 5,
      'Cabin Vibe': 4,
    },
    meta: {
      Drive: '1.5–2 hrs',
      'Best For': 'Beach climbing + food scene',
      Airbnb: 'Excellent (cabins and cottages)',
    },
  },
];

const compareRows = [
  ['Leavenworth', '●○○○○', '●●●●○', '●●●●○', '●●●●●', '●●●●●', '●●●●●', '2 hrs'],
  ['Mt. St. Helens', '●●●●●', '●○○○○', '●●●●○', '●●●○○', '●○○○○', '●●●●○', '3 hrs'],
  ['Index / Skykomish', '●●●○○', '●●●●●*', '●●●●●', '●●●●●', '●●○○○', '●●●●○', '1–1.5 hrs'],
  ['Bellingham', '○○○○○', '○○○○○', '●●●○○', '●●●●○', '●●●●●', '●●●●○', '1.5–2 hrs'],
];

const destinationOptions = [
  { value: 'leavenworth', label: 'Leavenworth' },
  { value: 'st-helens', label: 'Mt. St. Helens' },
  { value: 'index-skykomish', label: 'Index-Skykomish' },
  { value: 'bellingham', label: 'Bellingham' },
];

const summerDateOptions = [
  { value: '2026-06-12', label: 'June 12-14', month: 'June' },
  { value: '2026-06-19', label: 'June 19-21', month: 'June' },
  { value: '2026-06-26', label: 'June 26-28', month: 'June' },
  { value: '2026-07-10', label: 'July 10-12', month: 'July' },
  { value: '2026-07-17', label: 'July 17-19', month: 'July' },
  { value: '2026-07-24', label: 'July 24-26', month: 'July' },
  { value: '2026-08-07', label: 'August 7-9', month: 'August' },
  { value: '2026-08-14', label: 'August 14-16', month: 'August' },
  { value: '2026-08-21', label: 'August 21-23', month: 'August' },
  { value: '2026-08-28', label: 'August 28-30', month: 'August' },
];

const destinationAliases = {
  leavenworth: 'leavenworth',
  'leavenworth & icicle creek': 'leavenworth',
  'mt. st. helens': 'st-helens',
  'mt st helens': 'st-helens',
  'mount st helens': 'st-helens',
  'mount st. helens': 'st-helens',
  'st helens': 'st-helens',
  'st. helens': 'st-helens',
  'index-skykomish': 'index-skykomish',
  'index / skykomish': 'index-skykomish',
  'index, skykomish & gold bar': 'index-skykomish',
  index: 'index-skykomish',
  skykomish: 'index-skykomish',
  bellingham: 'bellingham',
  'bellingham & chuckanut': 'bellingham',
  chuckanut: 'bellingham',
};

function loadStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveStorage(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function normalizeDestinationId(value) {
  const normalized = String(value || '')
    .toLowerCase()
    .trim();
  return destinationAliases[normalized] || 'leavenworth';
}

function isValidListingPhoto(value) {
  const url = String(value || '').trim();
  if (!url) return false;
  if (
    /ic-system-gf-gold-left-laurel|AirbnbPlatformAssets-Review-AI-Synthesis|\/user\/|avatar|profile|icon|logo|map|badge|laurel/i.test(
      url,
    )
  ) {
    return false;
  }
  return /^https?:\/\//i.test(url);
}

function sanitizeListingPhotos(input) {
  const candidates = Array.isArray(input.photos)
    ? input.photos
    : [input.photo].filter(Boolean);
  const seen = new Set();

  return candidates.filter((photo) => {
    const normalized = String(photo || '').trim();
    if (!isValidListingPhoto(normalized)) return false;
    if (seen.has(normalized)) return false;
    seen.add(normalized);
    return true;
  });
}

function inferDestinationFromListing(input) {
  const haystack = [
    input.title,
    input.guests,
    input.locationHint,
    input.url,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (
    /two private cabins \| connecting skybridge access|luxe & tranquil forest oasis|timeless historic home near downtown with hot tub|one level entertainers dream \*heated pool\*/.test(
      haystack,
    )
  ) {
    return 'st-helens';
  }

  if (
    /modern lake whatcom|blackbird lodge|home on 5 private acres|pine tree cottage|chuckanut area|whatcom county/.test(
      haystack,
    )
  ) {
    return 'bellingham';
  }

  if (
    /leavenworth|wenatchee|lake wenatchee|plain, wa|plain washington|icicle|chalet|otter chalet/.test(
      haystack,
    )
  ) {
    return 'leavenworth';
  }

  if (
    /merwin|cougar|yale|st helens|st\. helens|speelyai|lake merwin|gifford|silver lake|lewis river|kalama|ridgefield|la center|pine creek|backwoods brewery|columbia river|gorge/.test(
      haystack,
    )
  ) {
    return 'st-helens';
  }

  if (/index|skykomish|gold bar|wallace|monroe|beckler|barclay/.test(haystack)) {
    return 'index-skykomish';
  }

  if (/bellingham|whatcom|fairhaven|chuckanut|larrabee|samish/.test(haystack)) {
    return 'bellingham';
  }

  return normalizeDestinationId(input.destination);
}

function normalizeImportedListing(input) {
  const photos = sanitizeListingPhotos(input);
  return {
    id: crypto.randomUUID(),
    title: input.title || 'Untitled stay',
    price: input.price || '',
    guests: input.guests || '',
    rating: typeof input.rating === 'string' ? input.rating : String(input.rating || ''),
    photo: photos[0] || input.photo || '',
    photos,
    url: input.url || '',
    locationHint: input.locationHint || '',
    destination: inferDestinationFromListing(input),
    source: input.source || (String(input.url || '').includes('vrbo') ? 'vrbo' : 'airbnb'),
  };
}

function normalizeExistingListing(input) {
  const photos = sanitizeListingPhotos(input);
  return {
    ...input,
    id: input.id || crypto.randomUUID(),
    photo: photos[0] || input.photo || '',
    photos,
    locationHint: input.locationHint || '',
    destination: inferDestinationFromListing(input),
    rating: typeof input.rating === 'string' ? input.rating : String(input.rating || ''),
    source: input.source || (String(input.url || '').includes('vrbo') ? 'vrbo' : 'airbnb'),
  };
}

function isJunkListing(input) {
  const title = String(input?.title || '').trim();
  const url = String(input?.url || '').trim();
  const photo = String(input?.photo || '').trim();

  if (!url) return true;
  if (url === 'https://www.airbnb.com/' || url === 'https://www.airbnb.com') return true;
  if (/\/reviews(\?|$)/.test(url)) return true;
  if (title === 'Airbnb') return true;
  if (title.startsWith('Guest favoriteOne of the most loved homes on Airbnb')) return true;
  if (/ic-system-gf-gold-left-laurel/.test(photo)) return true;

  return false;
}

function formatListingPrice(rawPrice) {
  const value = String(rawPrice || '').replace(/\s+/g, ' ').trim();
  if (!value) return 'Price TBD';

  const nightlyMatch = value.match(/\$[\d,]+(?:\.\d{2})?\s*\/?\s*night/i);
  if (nightlyMatch) return nightlyMatch[0].replace(/\s+/g, ' ');

  const nightlyWordsMatch = value.match(/\$[\d,]+(?:\.\d{2})?.{0,24}?night/i);
  if (nightlyWordsMatch) return nightlyWordsMatch[0].replace(/Show price breakdown/gi, '').trim();

  const allPrices = value.match(/\$[\d,]+(?:\.\d{2})?/g) || [];
  if (allPrices.length >= 2) {
    return `${allPrices[0]} total (${allPrices[1]} alt)`;
  }
  if (allPrices.length === 1) {
    return `${allPrices[0]} total`;
  }

  return value.slice(0, 60);
}

function loadListingsFromStorage() {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(LISTINGS_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item) => item && typeof item === 'object')
        .map(normalizeExistingListing);
    }

    if (parsed && typeof parsed === 'object') {
      return [normalizeExistingListing(parsed)];
    }

    return [];
  } catch {
    return [];
  }
}

function normalizeVoteBallot(input) {
  return {
    id: crypto.randomUUID(),
    name: input.name || 'Anonymous',
    ranking: input.ranking,
    createdAt: input.createdAt || new Date().toISOString(),
  };
}

function normalizeDateVoteBallot(input) {
  const availableDates = Array.isArray(input.availableDates)
    ? input.availableDates.filter((value) =>
        summerDateOptions.some((option) => option.value === value),
      )
    : [];

  return {
    id: input.id || crypto.randomUUID(),
    name: input.name || 'Anonymous',
    availableDates,
    createdAt: input.createdAt || new Date().toISOString(),
  };
}

async function loadDestinationVotes() {
  const { data, error } = await supabase
    .from('destination_votes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error('Failed to load votes: ' + error.message);

  return (data || []).map((row) => ({
    id: row.id,
    name: row.name,
    ranking: row.ranking,
    createdAt: row.created_at,
  }));
}

async function saveDestinationVote(vote) {
  const { error } = await supabase.from('destination_votes').insert({
    id: vote.id,
    name: vote.name,
    ranking: vote.ranking,
    created_at: vote.createdAt,
  });
  if (error) throw new Error('Failed to save vote: ' + error.message);
}

async function loadDateVotes() {
  const { data, error } = await supabase
    .from('date_votes')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error('Failed to load date votes: ' + error.message);

  return (data || []).map((row) => normalizeDateVoteBallot({
    id: row.id,
    name: row.name,
    availableDates: row.available_dates,
    createdAt: row.created_at,
  }));
}

async function saveDateVote(vote) {
  const { error } = await supabase.from('date_votes').insert({
    id: vote.id,
    name: vote.name,
    available_dates: vote.availableDates,
    created_at: vote.createdAt,
  });
  if (error) throw new Error('Failed to save date vote: ' + error.message);
}

function mergeListingsByIdentity(primary, secondary) {
  const seen = new Set();
  return [...primary, ...secondary].filter((listing) => {
    const key = `${listing.url || ''}::${listing.title || ''}::${listing.price || ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function loadListingsFromRepo() {
  const { data, error } = await supabase
    .from('saved_stays')
    .select('*')
    .order('created_at', { ascending: true });

  if (error) throw new Error('Failed to load stays from Supabase: ' + error.message);

  return (data || [])
    .map((row) => ({
      ...row,
      locationHint: row.location_hint ?? '',
    }))
    .filter((item) => !isJunkListing(item))
    .map(normalizeExistingListing);
}

async function saveListingsToRepo(listings) {
  const rows = listings.map((l) => ({
    id: l.id,
    guests: l.guests || '',
    location_hint: l.locationHint || '',
    photo: l.photo || '',
    photos: l.photos || [],
    price: l.price || '',
    rating: l.rating || '',
    source: l.source || '',
    title: l.title || '',
    url: l.url || '',
    destination: l.destination || '',
  }));

  // Upsert current listings
  if (rows.length > 0) {
    const { error } = await supabase
      .from('saved_stays')
      .upsert(rows, { onConflict: 'id' });

    if (error) throw new Error('Failed to save stays to Supabase: ' + error.message);
  }

  // Remove stays that are no longer in the list
  const currentIds = listings.map((l) => l.id);
  const { error: deleteError } = await supabase
    .from('saved_stays')
    .delete()
    .not('id', 'in', `(${currentIds.join(',')})`);

  if (deleteError) throw new Error('Failed to clean up removed stays: ' + deleteError.message);
}

function useReveal() {
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    const reveal = () => {
      node.classList.add('is-visible');
    };

    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95) {
      reveal();
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          reveal();
          observer.disconnect();
        }
      },
      { threshold: 0.02, rootMargin: '0px 0px -8% 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return ref;
}

function DotRating({ value, accent }) {
  return (
    <div className="flex items-center gap-1 text-base leading-none">
      {Array.from({ length: 5 }, (_, index) => (
        <span
          key={index}
          className="inline-block h-2.5 w-2.5 rounded-full border border-black/20"
          style={{
            backgroundColor: index < value ? accent : 'transparent',
            opacity: index < value ? 1 : 0.45,
          }}
        />
      ))}
    </div>
  );
}

function EditorialImage({ src, alt, className, fallback, overlayClassName = '' }) {
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    setBroken(false);
  }, [src]);

  return (
    <div
      className={className}
      style={{
        backgroundImage: fallback,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {!broken ? (
        <img
          src={src}
          alt={alt}
          onError={() => setBroken(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
      <div className={overlayClassName} />
    </div>
  );
}

function ListingGalleryCard({ listing, onAssignDestination }) {
  const photos = (Array.isArray(listing.photos) && listing.photos.length
    ? listing.photos
    : [listing.photo].filter(Boolean)
  ).filter(isValidListingPhoto);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [listing.id]);

  const activePhoto = photos[activeIndex] || '';
  const canCycle = photos.length > 1;

  return (
    <article className="overflow-hidden rounded-[1.6rem] border border-black/10 bg-[#fffdf8]">
      <div className="relative">
        <EditorialImage
          src={activePhoto}
          alt={listing.title}
          fallback="linear-gradient(135deg, rgba(74,103,65,0.18), rgba(90,125,154,0.12))"
          className="relative h-64"
          overlayClassName=""
        />
        <div className="absolute left-4 top-4 rounded-full bg-black/35 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-white backdrop-blur">
          {listing.source}
        </div>
        {canCycle ? (
          <>
            <button
              type="button"
              onClick={() =>
                setActiveIndex((current) => (current - 1 + photos.length) % photos.length)
              }
              className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/30 text-white backdrop-blur"
            >
              ←
            </button>
            <button
              type="button"
              onClick={() => setActiveIndex((current) => (current + 1) % photos.length)}
              className="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/40 bg-black/30 text-white backdrop-blur"
            >
              →
            </button>
          </>
        ) : null}
      </div>

      <div className="border-t border-black/10 px-4 py-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {photos.slice(0, 6).map((photo, index) => (
            <button
              key={`${listing.id}-${photo}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              className={`relative h-16 w-20 flex-none overflow-hidden rounded-xl border ${
                index === activeIndex ? 'border-ink' : 'border-black/10'
              }`}
            >
              <EditorialImage
                src={photo}
                alt={`${listing.title} ${index + 1}`}
                fallback="linear-gradient(135deg, rgba(74,103,65,0.18), rgba(90,125,154,0.12))"
                className="relative h-full w-full"
                overlayClassName=""
              />
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-serif text-2xl">{listing.title}</h3>
            <p className="mt-1 text-sm text-ink/70">
              {formatListingPrice(listing.price)} · {listing.guests || 'Guest info TBD'}
            </p>
            <div className="mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-stone">
              {listing.locationHint || 'Location hint TBD'}
            </div>
          </div>
          <div className="font-mono text-sm text-stone">
            {listing.rating ? `★ ${listing.rating}` : listing.source.toUpperCase()}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <a
            href={listing.url}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-black/15 px-4 py-2"
          >
            View Listing ↗
          </a>
          <select
            value={listing.destination}
            onChange={(event) =>
              onAssignDestination(listing.id, event.target.value)
            }
            className="rounded-full border border-black/15 bg-transparent px-4 py-2 outline-none"
          >
            {destinationOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </article>
  );
}

function SavedStayPreview({ listing, accent, onAssignDestination }) {
  const imageUrl = isValidListingPhoto(listing.photo) ? listing.photo : '';

  return (
    <article className="grid gap-3 rounded-[1.4rem] border border-black/10 bg-[#fffdf8] p-3 sm:grid-cols-[108px,1fr]">
      <EditorialImage
        src={imageUrl}
        alt={listing.title}
        fallback={`linear-gradient(135deg, ${accent}44, rgba(250,248,244,0.8))`}
        className="relative min-h-[108px] overflow-hidden rounded-[1rem]"
        overlayClassName=""
      />
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <h4 className="font-serif text-xl leading-tight">{listing.title}</h4>
          <span className="font-mono text-xs text-stone">
            {listing.rating ? `★ ${listing.rating}` : listing.source.toUpperCase()}
          </span>
        </div>
        <p className="mt-1 text-sm text-ink/70">
          {formatListingPrice(listing.price)} · {listing.guests || 'Guest info TBD'}
        </p>
        <div className="mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-stone">
          {listing.locationHint || 'Location hint TBD'}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a
            href={listing.url}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-black/15 px-3 py-2 text-xs"
          >
            View Listing ↗
          </a>
          <select
            value={listing.destination}
            onChange={(event) => onAssignDestination(listing.id, event.target.value)}
            className="rounded-full border border-black/15 bg-transparent px-3 py-2 text-xs outline-none"
          >
            {destinationOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </article>
  );
}

function GroupRanking({ votes, onSubmit, voterName }) {
  const ref = useReveal();
  const [ranking, setRanking] = useState(destinationOptions.map((option) => option.value));

  const leaderboard = useMemo(() => {
    const scores = Object.fromEntries(destinationOptions.map((option) => [option.value, 0]));
    votes.forEach((vote) => {
      vote.ranking.forEach((destinationId, index) => {
        scores[destinationId] += destinationOptions.length - index;
      });
    });
    return [...destinationOptions]
      .map((option) => ({
        ...option,
        points: scores[option.value],
      }))
      .sort((left, right) => right.points - left.points);
  }, [votes]);

  const moveRank = (index, direction) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= ranking.length) return;
    setRanking((current) => {
      const next = [...current];
      [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
      return next;
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit(
      normalizeVoteBallot({
        name: voterName.trim() || 'Anonymous',
        ranking,
      }),
    );
    setRanking(destinationOptions.map((option) => option.value));
  };

  return (
    <section ref={ref} className="fade-section mb-8 rounded-[2rem] border border-black/10 bg-warm p-5 shadow-editorial sm:p-8">
      <div className="grid gap-8 lg:grid-cols-[1.1fr,0.9fr]">
        <div>
          <div className="font-mono text-xs uppercase tracking-[0.24em] text-stone">
            Group vote
          </div>
          <h2 className="mt-2 font-serif text-3xl">Stack-rank the destinations</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-ink/70">
            Each person orders the four options from best to worst. The board uses
            simple ranked points: 4 for first, 1 for last.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 rounded-[1.5rem] border border-black/10 bg-cream/70 p-5">
            <div className="space-y-3">
              {ranking.map((destinationId, index) => {
                const option = destinationOptions.find((entry) => entry.value === destinationId);
                return (
                  <div
                    key={destinationId}
                    className="flex items-center justify-between rounded-2xl border border-black/10 bg-warm px-4 py-3"
                  >
                    <div>
                      <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
                        Rank {index + 1}
                      </div>
                      <div className="mt-1 text-sm">{option.label}</div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => moveRank(index, -1)}
                        className="rounded-full border border-black/15 px-3 py-2 text-xs"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveRank(index, 1)}
                        className="rounded-full border border-black/15 px-3 py-2 text-xs"
                      >
                        ↓
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <button
              type="submit"
              className="mt-5 rounded-full bg-ink px-5 py-3 text-sm font-medium text-warm"
            >
              Submit ranking
            </button>
          </form>
        </div>

        <div className="rounded-[1.5rem] border border-black/10 bg-cream/70 p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-mono text-xs uppercase tracking-[0.24em] text-stone">
                Leaderboard
              </div>
              <h3 className="mt-2 font-serif text-2xl">Current order</h3>
            </div>
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-stone">
              {votes.length} ballot{votes.length === 1 ? '' : 's'}
            </div>
          </div>
          <div className="mt-5 space-y-3">
            {leaderboard.map((entry, index) => {
              const destination = destinations.find((item) => item.id === entry.value);
              return (
                <div
                  key={entry.value}
                  className="flex items-center justify-between rounded-2xl border border-black/10 bg-warm px-4 py-4"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold text-warm"
                      style={{ backgroundColor: destination.accent }}
                    >
                      {index + 1}
                    </div>
                    <div>
                      <div className="text-sm font-medium">{entry.label}</div>
                      <div className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
                        {destination.region}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-serif text-2xl">{entry.points}</div>
                    <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
                      points
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {votes.length ? (
            <div className="mt-5 rounded-2xl border border-black/10 bg-warm px-4 py-4">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
                Latest ballots
              </div>
              <div className="mt-3 space-y-2 text-sm text-ink/75">
                {votes.slice(0, 4).map((vote) => (
                  <div key={vote.id}>
                    {vote.name}: {vote.ranking.map((id) => destinationOptions.find((entry) => entry.value === id)?.label).join(' → ')}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function SummerDateVoting({ dateVotes, onSubmit, voterName }) {
  const ref = useReveal();
  const [selectedDates, setSelectedDates] = useState([]);

  const groupedDateOptions = useMemo(() => {
    return summerDateOptions.reduce((accumulator, option) => {
      accumulator[option.month] = [...(accumulator[option.month] || []), option];
      return accumulator;
    }, {});
  }, []);

  const leaderboard = useMemo(() => {
    const counts = Object.fromEntries(summerDateOptions.map((option) => [option.value, 0]));
    dateVotes.forEach((vote) => {
      vote.availableDates.forEach((dateValue) => {
        if (counts[dateValue] !== undefined) counts[dateValue] += 1;
      });
    });

    return summerDateOptions
      .map((option) => ({
        ...option,
        votes: counts[option.value],
      }))
      .sort((left, right) => {
        if (right.votes !== left.votes) return right.votes - left.votes;
        return left.value.localeCompare(right.value);
      });
  }, [dateVotes]);

  const toggleDate = (value) => {
    setSelectedDates((current) =>
      current.includes(value)
        ? current.filter((entry) => entry !== value)
        : [...current, value].sort(),
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit(
      normalizeDateVoteBallot({
        name: voterName.trim() || 'Anonymous',
        availableDates: selectedDates,
      }),
    );
    setSelectedDates([]);
  };

  return (
    <section ref={ref} className="fade-section mb-8 rounded-[2rem] border border-black/10 bg-warm p-5 shadow-editorial sm:p-8">
      <div className="grid gap-8 lg:grid-cols-[1.05fr,0.95fr]">
        <div>
          <div className="font-mono text-xs uppercase tracking-[0.24em] text-stone">
            Summer dates
          </div>
          <h2 className="mt-2 font-serif text-3xl">Vote on weekends that work</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-ink/70">
            Each person checks every Friday to Sunday weekend they can make in summer
            2026. The board highlights the dates with the most overlap.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 rounded-[1.5rem] border border-black/10 bg-cream/70 p-5">
            <div className="space-y-4">
              {Object.entries(groupedDateOptions).map(([month, options]) => (
                <div key={month}>
                  <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
                    {month}
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {options.map((option) => {
                      const checked = selectedDates.includes(option.value);
                      return (
                        <label
                          key={option.value}
                          className={`flex cursor-pointer items-center justify-between rounded-2xl border px-4 py-3 text-sm transition ${
                            checked
                              ? 'border-moss bg-moss/10'
                              : 'border-black/10 bg-warm'
                          }`}
                        >
                          <span>{option.label}</span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDate(option.value)}
                            className="h-4 w-4 accent-[#4a6741]"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="submit"
              className="mt-5 rounded-full bg-ink px-5 py-3 text-sm font-medium text-warm"
            >
              Submit summer dates
            </button>
          </form>
        </div>

        <div className="rounded-[1.5rem] border border-black/10 bg-cream/70 p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-mono text-xs uppercase tracking-[0.24em] text-stone">
                Availability board
              </div>
              <h3 className="mt-2 font-serif text-2xl">Best overlap</h3>
            </div>
            <div className="font-mono text-xs uppercase tracking-[0.2em] text-stone">
              {dateVotes.length} response{dateVotes.length === 1 ? '' : 's'}
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {leaderboard.map((entry, index) => (
              <div
                key={entry.value}
                className="flex items-center justify-between rounded-2xl border border-black/10 bg-warm px-4 py-4"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-sm font-semibold text-warm">
                    {index + 1}
                  </div>
                  <div>
                    <div className="text-sm font-medium">{entry.label}</div>
                    <div className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
                      {entry.month}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-serif text-2xl">{entry.votes}</div>
                  <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
                    available
                  </div>
                </div>
              </div>
            ))}
          </div>

          {dateVotes.length ? (
            <div className="mt-5 rounded-2xl border border-black/10 bg-warm px-4 py-4">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
                Latest responses
              </div>
              <div className="mt-3 space-y-2 text-sm text-ink/75">
                {dateVotes.slice(0, 4).map((vote) => (
                  <div key={vote.id}>
                    {vote.name}: {vote.availableDates.length
                      ? vote.availableDates
                          .map((value) => summerDateOptions.find((option) => option.value === value)?.label)
                          .filter(Boolean)
                          .join(', ')
                      : 'No weekends selected'}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function ImportedStaysBoard({ listings, onAssignDestination, onRemoveListing }) {
  const ref = useReveal();
  const [expanded, setExpanded] = useState(false);

  return (
    <section
      ref={ref}
      className="fade-section rounded-[2rem] border border-black/10 bg-warm p-5 shadow-editorial sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="font-mono text-xs uppercase tracking-[0.24em] text-stone">
            Imported stays
          </div>
          <h2 className="mt-2 font-serif text-3xl">Shortlist on the main page</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/70">
            Every scraped Airbnb or VRBO listing is visible here. Use the destination
            dropdown to place each stay into the right trip card below.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="font-mono text-xs uppercase tracking-[0.22em] text-stone">
            {listings.length} imported stay{listings.length === 1 ? '' : 's'}
          </div>
          <button
            type="button"
            onClick={() => setExpanded((current) => !current)}
            className="rounded-full border border-black/15 px-4 py-2 text-sm text-ink/75"
          >
            {expanded ? 'Hide shortlist' : 'Show shortlist'}
          </button>
        </div>
      </div>

      {expanded && listings.length ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {listings.map((listing) => (
            <article
              key={listing.id}
              className="grid gap-4 rounded-[1.5rem] border border-black/10 bg-cream/60 p-4 sm:grid-cols-[152px,1fr]"
            >
              <div
                className="min-h-[120px] rounded-[1.25rem] bg-cover bg-center"
                style={{
                  backgroundImage: `linear-gradient(135deg, rgba(74,103,65,0.25), rgba(90,125,154,0.12)), url(${listing.photo})`,
                  backgroundColor: '#d8d0c4',
                }}
              />
              <div className="flex min-w-0 flex-col gap-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <h3 className="truncate font-serif text-2xl">{listing.title}</h3>
                    <p className="mt-1 text-sm text-ink/70">
                      {formatListingPrice(listing.price)} · {listing.guests || 'Guest info TBD'}
                    </p>
                    <div className="mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-stone">
                      {listing.locationHint || 'Location hint TBD'}
                    </div>
                  </div>
                  <div className="font-mono text-sm text-stone">
                    {listing.rating ? `★ ${listing.rating}` : listing.source.toUpperCase()}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <a
                    href={listing.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-black/15 px-4 py-2"
                  >
                    View Listing ↗
                  </a>
                  <button
                    type="button"
                    onClick={() => onRemoveListing(listing.id)}
                    className="rounded-full border border-black/15 px-4 py-2"
                  >
                    Remove
                  </button>
                  <select
                    value={listing.destination}
                    onChange={(event) =>
                      onAssignDestination(listing.id, event.target.value)
                    }
                    className="rounded-full border border-black/15 bg-transparent px-4 py-2 outline-none"
                  >
                    {destinationOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="font-mono text-xs uppercase tracking-[0.22em] text-stone">
                  📍 {destinationOptions.find((option) => option.value === listing.destination)?.label}
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : expanded ? (
        <div className="mt-6 rounded-[1.5rem] border border-dashed border-black/20 bg-cream/50 px-5 py-10 text-center text-sm text-ink/60">
          No imported stays yet.
        </div>
      ) : (
        <div className="mt-5 rounded-[1.5rem] border border-dashed border-black/15 bg-cream/40 px-5 py-5 text-sm text-ink/60">
          Hidden by default to keep the destination page focused. Open it when you
          want to audit or reassign the full imported stay list.
        </div>
      )}
    </section>
  );
}

function StayBrowserModal({
  destination,
  listings,
  open,
  onClose,
  onAssignDestination,
}) {
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open || !destination) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${destination.name} cabin browser`}
        className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-[2rem] bg-warm shadow-editorial"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="z-20 flex items-start justify-between gap-4 border-b border-black/10 bg-warm px-5 py-4 sm:px-8 sm:py-5">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.24em] text-stone">
              Area cabin browser
            </div>
            <h3 className="mt-2 font-serif text-3xl">{destination.name}</h3>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-ink/70">
              All saved stays currently mapped to this destination. Reassign anything
              that looks out of place without stretching the main card layout.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cabin browser"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-black/10 text-xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="min-h-0 overflow-x-hidden overflow-y-auto px-5 pb-5 pt-5 sm:px-8 sm:pb-8 sm:pt-6">
          <div className="mb-5 font-mono text-[11px] uppercase tracking-[0.22em] text-stone">
            {listings.length} cabin{listings.length === 1 ? '' : 's'} in this area
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {listings.map((listing) => (
              <ListingGalleryCard
                key={listing.id}
                listing={listing}
                onAssignDestination={onAssignDestination}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function DestinationCard({
  destination,
  imageUrl,
  isReversed,
  isCollapsed,
  onToggle,
  onEditPhoto,
  savedListings,
  onAssignDestination,
  onBrowseAllStays,
}) {
  const ref = useReveal();
  const visibleListings = savedListings.slice(0, 3);

  return (
    <article
      ref={ref}
      className="fade-section overflow-hidden rounded-[2rem] border border-black/10 bg-warm shadow-editorial"
      style={{ transitionDelay: `${Number(destination.number) * 90}ms` }}
    >
      <div
        className={`flex flex-col ${
          isReversed ? 'lg:flex-row-reverse' : 'lg:flex-row'
        }`}
      >
        <div className="group relative min-h-[320px] overflow-hidden lg:min-h-[580px] lg:w-[45%]">
          <EditorialImage
            src={imageUrl}
            alt={destination.name}
            fallback={destination.fallback}
            className="absolute inset-0 transition duration-500 group-hover:scale-[1.03]"
            overlayClassName="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/10"
          />
          <button
            type="button"
            onClick={() => onEditPhoto(destination)}
            className="absolute right-4 top-4 z-10 rounded-full border border-white/50 bg-black/25 px-3 py-2 text-xs font-medium text-white backdrop-blur"
          >
            ✎ Edit Photo
          </button>
          {destination.topPick ? (
            <div className="absolute left-4 top-4 z-10 rounded-full bg-moss px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-warm">
              ★ Top Pick
            </div>
          ) : null}
          <div className="absolute left-4 top-14 z-10 rounded-full border border-white/25 bg-black/25 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-white backdrop-blur">
            {savedListings.length} saved stay{savedListings.length === 1 ? '' : 's'}
          </div>
          <div className="absolute inset-x-0 bottom-0 z-10 p-6 text-white lg:p-8">
            <div className="mb-4 flex items-end justify-between">
              <span className="text-7xl font-serif leading-none text-white/20 lg:text-8xl">
                {destination.number}
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.28em] text-white/75">
                {destination.region}
              </span>
            </div>
            <h3 className="max-w-xs font-serif text-3xl leading-tight lg:text-4xl">
              {destination.name}
            </h3>
          </div>
        </div>

        <div className="lg:w-[55%]">
          <button
            type="button"
            onClick={onToggle}
            className="flex w-full items-center justify-between border-b border-black/10 px-5 py-4 text-left lg:hidden"
          >
            <span className="font-mono text-xs uppercase tracking-[0.24em] text-stone">
              Tap to {isCollapsed ? 'expand' : 'collapse'} itinerary
            </span>
            <span className="text-xl">{isCollapsed ? '+' : '−'}</span>
          </button>

          <div className={`${isCollapsed ? 'hidden' : 'block'} p-5 sm:p-7 lg:block lg:p-8`}>
            <p
              className="mb-4 font-serif text-2xl italic"
              style={{ color: destination.accent }}
            >
              {destination.tagline}
            </p>
            <p className="max-w-3xl text-[15px] leading-7 text-ink/80">
              {destination.description}
            </p>

            <div className="mt-8">
              <div className="mb-3 font-mono text-xs uppercase tracking-[0.28em] text-stone">
                Photo Notes
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {destination.gallery.map((item) => (
                  <div
                    key={item.label}
                    className="overflow-hidden rounded-[1.4rem] border border-black/10 bg-cream/60"
                  >
                    <EditorialImage
                      src={item.image}
                      alt={item.label}
                      fallback={destination.fallback}
                      className="relative h-40"
                      overlayClassName="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent"
                    />
                    <div className="border-t border-black/10 px-4 py-3">
                      <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
                        {item.label}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="font-mono text-xs uppercase tracking-[0.28em] text-stone">
                  Saved Stays In This Zone
                </div>
                <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-stone">
                  {savedListings.length} stay{savedListings.length === 1 ? '' : 's'}
                </div>
              </div>
              {savedListings.length ? (
                <div className="grid gap-3">
                  {visibleListings.map((listing) => (
                    <SavedStayPreview
                      key={listing.id}
                      listing={listing}
                      accent={destination.accent}
                      onAssignDestination={onAssignDestination}
                    />
                  ))}
                  {savedListings.length > 3 ? (
                    <button
                      type="button"
                      onClick={() => onBrowseAllStays(destination)}
                      className="mt-1 w-fit rounded-full border border-black/15 px-4 py-2 text-sm text-ink/75"
                    >
                      {`Browse all ${savedListings.length} cabins`}
                    </button>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-black/20 bg-cream/50 px-4 py-5 text-sm text-ink/60">
                  No imported stays assigned here yet. Use the Saved Stays tab or
                  move listings into this destination from another zone.
                </div>
              )}
            </div>

            <div className="mt-8">
              <div className="mb-3 font-mono text-xs uppercase tracking-[0.28em] text-stone">
                What&apos;s There
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {destination.whatsThere.map((item) => (
                  <div
                    key={item}
                    className="rounded-2xl border border-black/10 bg-cream/80 px-4 py-3 text-sm leading-6"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8">
              <div className="mb-3 font-mono text-xs uppercase tracking-[0.28em] text-stone">
                The Weekend
              </div>
              <div className="grid gap-4 lg:grid-cols-3">
                {[
                  ['🌙 Friday Evening', destination.weekend.friday],
                  ['☀️ Saturday', destination.weekend.saturday],
                  ['🌅 Sunday Morning', destination.weekend.sunday],
                ].map(([label, items]) => (
                  <div
                    key={label}
                    className="rounded-2xl border border-black/10 bg-[#fffdf8] px-4 py-4"
                  >
                    <div className="border-b border-black/10 pb-3 font-mono text-[11px] uppercase tracking-[0.24em] text-ink">
                      {label}
                    </div>
                    <ul className="mt-4 space-y-3 text-sm leading-6 text-ink/80">
                      {items.map((item) => (
                        <li key={item} className="flex gap-2">
                          <span className="mt-2 h-1.5 w-1.5 rounded-full bg-current" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8">
              <div className="mb-3 font-mono text-xs uppercase tracking-[0.28em] text-stone">
                Scorecard
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {Object.entries(destination.scores).map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between rounded-2xl border border-black/10 px-4 py-3"
                  >
                    <span className="text-sm text-ink/75">{label}</span>
                    <DotRating value={value} accent={destination.accent} />
                  </div>
                ))}
              </div>
              {destination.hotSpringNote ? (
                <p className="mt-3 text-sm text-stone">{destination.hotSpringNote}</p>
              ) : null}
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {Object.entries(destination.meta).map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-black/10 bg-cream/70 px-4 py-4"
                >
                  <div className="font-mono text-[11px] uppercase tracking-[0.24em] text-stone">
                    {label}
                  </div>
                  <div className="mt-2 text-sm leading-6">{value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

function CompareTable() {
  const ref = useReveal();
  return (
    <section ref={ref} className="fade-section">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl text-ink">Quick comparison</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/70">
            Balanced for a Friday-evening departure, a full Saturday, and a clean
            Sunday return to the Seattle area.
          </p>
        </div>
      </div>

      <div className="scrollbar-thin overflow-x-auto rounded-[1.75rem] border border-black/10 bg-warm shadow-editorial">
        <table className="min-w-[900px] w-full border-collapse text-left">
          <thead className="bg-ink text-warm">
            <tr>
              {[
                'Destination',
                'Caves',
                'Hot Springs',
                'Waterfalls',
                'Climbing',
                'Food/Drink',
                'Cabin Vibe',
                'Drive',
              ].map((header) => (
                <th
                  key={header}
                  className="px-5 py-4 font-mono text-[11px] uppercase tracking-[0.24em]"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {compareRows.map((row, index) => {
              const accent = destinations[index].accent;
              return (
                <tr
                  key={row[0]}
                  className={index % 2 === 0 ? 'bg-warm' : 'bg-cream/70'}
                >
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="px-5 py-4 align-top text-sm">
                      {cellIndex === 0 ? (
                        <div className="flex items-center gap-2">
                          <span>{cell}</span>
                          {cell.includes('Leavenworth') ? (
                            <span className="rounded-full bg-moss px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-warm">
                              Top Pick
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        <span style={{ color: cell.includes('●') ? accent : undefined }}>
                          {cell}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-stone">
        *Goldmyer requires a lottery reservation months in advance.
      </p>
    </section>
  );
}

function ListingModal({ open, onClose, onSubmit }) {
  const [jsonValue, setJsonValue] = useState('');
  const [manual, setManual] = useState({
    title: '',
    price: '',
    guests: '',
    rating: '',
    photo: '',
    url: '',
    destination: 'leavenworth',
  });

  useEffect(() => {
    if (!open) {
      setJsonValue('');
      setManual({
        title: '',
        price: '',
        guests: '',
        rating: '',
        photo: '',
        url: '',
        destination: 'leavenworth',
      });
    }
  }, [open]);

  if (!open) return null;

  const handleJsonSubmit = (event) => {
    event.preventDefault();
    try {
      const parsed = JSON.parse(jsonValue);
      const normalized = Array.isArray(parsed)
        ? parsed.map(normalizeImportedListing)
        : [normalizeImportedListing(parsed)];
      onSubmit(normalized);
      onClose();
    } catch {
      window.alert('That JSON did not parse. Use the manual form or fix the pasted blob.');
    }
  };

  const handleManualSubmit = (event) => {
    event.preventDefault();
    onSubmit([
      normalizeImportedListing({
        ...manual,
        source: manual.url.includes('vrbo') ? 'vrbo' : 'airbnb',
      }),
    ]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-[2rem] bg-warm p-5 shadow-editorial sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.24em] text-stone">
              Saved stays
            </div>
            <h3 className="mt-2 font-serif text-3xl">Paste a listing or fill it in manually</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-black/10 px-4 py-2 text-sm"
          >
            Close
          </button>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={handleJsonSubmit} className="rounded-[1.5rem] border border-black/10 bg-cream/70 p-5">
            <div className="font-mono text-xs uppercase tracking-[0.24em] text-stone">
              Paste JSON
            </div>
            <textarea
              value={jsonValue}
              onChange={(event) => setJsonValue(event.target.value)}
              placeholder='[{"title":"Cozy Creekside Chalet","price":"$285/night"},{"title":"River Cabin","price":"$310/night"}]'
              className="mt-4 min-h-[260px] w-full rounded-2xl border border-black/10 bg-warm px-4 py-3 text-sm outline-none focus:border-moss"
            />
            <p className="mt-3 text-sm leading-6 text-ink/65">
              Accepts either one listing object or an array of visible search results
              copied from the upgraded bookmarklet.
            </p>
            <button
              type="submit"
              className="mt-4 rounded-full bg-ink px-5 py-3 text-sm font-medium text-warm"
            >
              Save pasted listing
            </button>
          </form>

          <form onSubmit={handleManualSubmit} className="rounded-[1.5rem] border border-black/10 bg-cream/70 p-5">
            <div className="font-mono text-xs uppercase tracking-[0.24em] text-stone">
              Manual form
            </div>
            <div className="mt-4 grid gap-4">
              {[
                ['title', 'Listing name'],
                ['price', 'Price per night'],
                ['guests', 'Guests / Bedrooms'],
                ['rating', 'Rating'],
                ['photo', 'Photo URL'],
                ['url', 'Listing URL'],
              ].map(([key, label]) => (
                <label key={key} className="text-sm">
                  <span className="mb-2 block text-ink/75">{label}</span>
                  <input
                    value={manual[key]}
                    onChange={(event) =>
                      setManual((current) => ({ ...current, [key]: event.target.value }))
                    }
                    className="w-full rounded-2xl border border-black/10 bg-warm px-4 py-3 outline-none focus:border-moss"
                  />
                </label>
              ))}
              <label className="text-sm">
                <span className="mb-2 block text-ink/75">Destination</span>
                <select
                  value={manual.destination}
                  onChange={(event) =>
                    setManual((current) => ({
                      ...current,
                      destination: event.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-black/10 bg-warm px-4 py-3 outline-none focus:border-moss"
                >
                  {destinationOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button
              type="submit"
              className="mt-4 rounded-full bg-moss px-5 py-3 text-sm font-medium text-warm"
            >
              Save manual listing
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function SavedStays({
  listings,
  onOpenModal,
  onRemoveListing,
  onAssignDestination,
  repoSyncMessage,
}) {
  const ref = useReveal();
  const [instructionsOpen, setInstructionsOpen] = useState(true);

  return (
    <section ref={ref} className="fade-section">
      <div className="flex flex-col gap-4 rounded-[2rem] border border-black/10 bg-warm p-5 shadow-editorial sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="font-mono text-xs uppercase tracking-[0.24em] text-stone">
              Local storage
            </div>
            <h2 className="mt-2 font-serif text-3xl text-ink">Saved stays</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/70">
              Keep shortlists tied to each destination. Listings persist in
              `localStorage` across sessions under `wa-trips-listings`.
            </p>
            <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.2em] text-stone">
              Repo mirror: {repoSyncMessage}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenModal}
            className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-warm"
          >
            Paste Listing
          </button>
        </div>

        <div className="rounded-[1.5rem] border border-black/10 bg-cream/75">
          <button
            type="button"
            onClick={() => setInstructionsOpen((current) => !current)}
            className="flex w-full items-center justify-between px-5 py-4 text-left"
          >
            <span className="font-mono text-xs uppercase tracking-[0.24em] text-stone">
              How to save listings
            </span>
            <span>{instructionsOpen ? '−' : '+'}</span>
          </button>
          {instructionsOpen ? (
            <div className="border-t border-black/10 px-5 py-5 text-sm leading-7 text-ink/75">
              <p>
                Drag this button to your bookmarks bar, then click it on an
                Airbnb or VRBO search page to copy the visible listings. It also
                still works on individual listing pages.
              </p>
              <div className="mt-4">
                <a
                  href={bookmarkletCode}
                  className="inline-flex rounded-full border border-black/20 bg-warm px-4 py-3 font-medium"
                >
                  📌 Save Listing
                </a>
              </div>
              <p className="mt-4">
                Suggested flow: search with your actual summer 2026 dates and up to
                6 guests, run the bookmarklet on the results page, then hit
                <strong> Paste Listing</strong> and paste the copied JSON array. If
                extraction fails, use the manual form.
              </p>
            </div>
          ) : null}
        </div>

        <div className="grid gap-4">
          {listings.length === 0 ? (
            <div className="rounded-[1.5rem] border border-dashed border-black/20 bg-cream/60 px-5 py-10 text-center text-sm text-ink/60">
              No saved stays yet. Start with the bookmarklet or enter one by hand.
            </div>
          ) : (
            listings.map((listing) => (
              <article
                key={listing.id}
                className="grid gap-4 rounded-[1.5rem] border border-black/10 bg-cream/60 p-4 sm:grid-cols-[160px,1fr]"
              >
                <div
                  className="min-h-[120px] rounded-[1.25rem] bg-cover bg-center"
                  style={{
                    backgroundImage: `linear-gradient(135deg, rgba(74,103,65,0.35), rgba(90,125,154,0.2)), url(${listing.photo})`,
                    backgroundColor: '#d8d0c4',
                  }}
                />
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="font-serif text-2xl">{listing.title}</h3>
                      <p className="mt-1 text-sm text-ink/70">
                        {formatListingPrice(listing.price)} · {listing.guests || 'Guest info TBD'}
                      </p>
                      <div className="mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-stone">
                        {listing.locationHint || 'Location hint TBD'}
                      </div>
                    </div>
                    <div className="font-mono text-sm text-stone">
                      {listing.rating ? `★ ${listing.rating}` : 'Rating TBD'}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <a
                      href={listing.url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full border border-black/15 px-4 py-2"
                    >
                      View Listing ↗
                    </a>
                    <button
                      type="button"
                      onClick={() => onRemoveListing(listing.id)}
                      className="rounded-full border border-black/15 px-4 py-2"
                    >
                      Remove
                    </button>
                    <select
                      value={listing.destination}
                      onChange={(event) =>
                        onAssignDestination(listing.id, event.target.value)
                      }
                      className="rounded-full border border-black/15 bg-transparent px-4 py-2 outline-none"
                    >
                      {destinationOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="font-mono text-xs uppercase tracking-[0.22em] text-stone">
                    📍 {destinationOptions.find((option) => option.value === listing.destination)?.label}
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState('Destinations');
  const [listings, setListings] = useState(() => loadListingsFromStorage());
  const [photos, setPhotos] = useState(() =>
    typeof window === 'undefined' ? {} : loadStorage(PHOTOS_KEY, {}),
  );
  const [votes, setVotes] = useState([]);
  const [dateVotes, setDateVotes] = useState([]);
  const [voterName, setVoterName] = useState(() =>
    typeof window === 'undefined' ? '' : localStorage.getItem('wa-trips-voter-name') || '',
  );
  const [repoSyncMessage, setRepoSyncMessage] = useState('Connecting to repo mirror');
  const [listingsHydrated] = useState(() => typeof window === 'undefined' || window.localStorage.getItem(LISTINGS_KEY) !== null);
  const [photosHydrated] = useState(() => typeof window === 'undefined' || window.localStorage.getItem(PHOTOS_KEY) !== null);
  const [modalOpen, setModalOpen] = useState(false);
  const [stayBrowserDestinationId, setStayBrowserDestinationId] = useState(null);
  const [collapsedCards, setCollapsedCards] = useState(() =>
    Object.fromEntries(destinations.map((destination) => [destination.id, destination.id !== 'leavenworth'])),
  );
  const [showTopButton, setShowTopButton] = useState(false);

  useEffect(() => {
    setListings((current) => current.filter((listing) => !isJunkListing(listing)));
  }, []);

  useEffect(() => {
    let cancelled = false;

    loadListingsFromRepo()
      .then((repoListings) => {
        if (cancelled) return;
        setListings(repoListings);
        saveStorage(LISTINGS_KEY, repoListings);
        setRepoSyncMessage(
          repoListings.length
            ? `${repoListings.length} stays loaded from repo`
            : 'Repo mirror connected',
        );
      })
      .catch(() => {
        if (!cancelled) {
          setRepoSyncMessage('Repo mirror unavailable');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!listingsHydrated && listings.length === 0) return;
    saveStorage(LISTINGS_KEY, listings);
  }, [listings, listingsHydrated]);

  useEffect(() => {
    if (repoSyncMessage === 'Connecting to repo mirror') return;

    saveListingsToRepo(listings)
      .then(() => {
        setRepoSyncMessage(`${listings.length} stays mirrored to repo`);
      })
      .catch(() => {
        setRepoSyncMessage('Could not write stays to repo');
      });
  }, [listings, repoSyncMessage]);

  useEffect(() => {
    if (!photosHydrated && Object.keys(photos).length === 0) return;
    saveStorage(PHOTOS_KEY, photos);
  }, [photos, photosHydrated]);

  useEffect(() => {
    let cancelled = false;
    loadDestinationVotes()
      .then((data) => { if (!cancelled) setVotes(data); })
      .catch(() => {});
    loadDateVotes()
      .then((data) => { if (!cancelled) setDateVotes(data); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    localStorage.setItem('wa-trips-voter-name', voterName);
  }, [voterName]);

  useEffect(() => {
    const onScroll = () => setShowTopButton(window.scrollY > 500);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const listingCountByDestination = useMemo(() => {
    return listings.reduce((accumulator, listing) => {
      accumulator[listing.destination] = (accumulator[listing.destination] || 0) + 1;
      return accumulator;
    }, {});
  }, [listings]);

  const listingsByDestination = useMemo(() => {
    return listings.reduce((accumulator, listing) => {
      accumulator[listing.destination] = [...(accumulator[listing.destination] || []), listing];
      return accumulator;
    }, {});
  }, [listings]);

  const handlePhotoEdit = (destination) => {
    const currentValue = photos[destination.id] || '';
    const nextValue = window.prompt(
      `Paste a custom image URL for ${destination.name}`,
      currentValue,
    );
    if (nextValue === null) return;
    setPhotos((current) => ({
      ...current,
      [destination.id]: nextValue.trim(),
    }));
  };

  const handleAddListing = (incomingListings) => {
    setListings((current) => [...incomingListings, ...current]);
  };

  const handleRemoveListing = (id) => {
    setListings((current) => current.filter((listing) => listing.id !== id));
  };

  const handleAssignDestination = (id, destination) => {
    setListings((current) =>
      current.map((listing) =>
        listing.id === id ? { ...listing, destination } : listing,
      ),
    );
  };

  const handleVoteSubmit = (vote) => {
    setVotes((current) => [vote, ...current]);
    saveDestinationVote(vote).catch(() => {});
  };

  const handleDateVoteSubmit = (vote) => {
    setDateVotes((current) => [vote, ...current]);
    saveDateVote(vote).catch(() => {});
  };

  const activeStayBrowserDestination = destinations.find(
    (destination) => destination.id === stayBrowserDestinationId,
  );

  return (
    <div className="editorial-shell min-h-screen text-ink">
      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pt-10">
        <section className="relative overflow-hidden rounded-[2.5rem] border border-black/10 bg-warm/90 px-6 py-8 shadow-editorial sm:px-8 sm:py-10 lg:px-12 lg:py-14">
          <div className="absolute -right-16 top-8 hidden h-48 w-48 rounded-full bg-sky/15 blur-3xl lg:block" />
          <div className="absolute bottom-0 left-0 hidden h-40 w-40 rounded-full bg-rust/10 blur-3xl lg:block" />
          <div className="relative">
            <div className="font-mono text-[11px] uppercase tracking-[0.34em] text-stone">
              Summer 2026 · Up to 6 people · Fri–Sun weekends from Seattle
            </div>
            <h1 className="mt-5 max-w-4xl font-serif text-5xl leading-[0.96] tracking-tight sm:text-6xl lg:text-7xl">
              Washington <span className="italic text-moss">Adventure</span>{' '}
              Getaways
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-8 text-ink/75 sm:text-lg">
              Four weekend destinations with bouldering, hot springs, waterfalls,
              and that perfect remote cabin vibe.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {[
                'Caves & Lava Tubes',
                'Hot Springs',
                'Waterfalls',
                'Bouldering',
                'Cabin Airbnb',
              ].map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-black/15 px-4 py-2 text-xs font-medium tracking-[0.14em] text-ink/75"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-8">
          <div className="inline-flex flex-wrap gap-2 rounded-full border border-black/10 bg-warm/80 p-2 shadow-sm">
            {tabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-full px-4 py-2 text-sm transition ${
                  activeTab === tab
                    ? 'bg-ink text-warm'
                    : 'text-ink/70 hover:bg-cream'
                }`}
              >
                {tab}
                {tab === 'Saved Stays' ? ` (${listings.length})` : ''}
              </button>
            ))}
          </div>
        </section>

        <section className="mt-8">
          {activeTab === 'Destinations' ? (
            <div className="space-y-8">
              <div className="rounded-[2rem] border border-black/10 bg-warm p-5 shadow-editorial sm:p-8">
                <div className="font-mono text-xs uppercase tracking-[0.24em] text-stone">Your identity</div>
                <h2 className="mt-2 font-serif text-3xl">Who&rsquo;s voting?</h2>
                <p className="mt-3 max-w-md text-sm leading-6 text-ink/70">
                  Enter your name once and it carries across all votes below.
                </p>
                <input
                  value={voterName}
                  onChange={(event) => setVoterName(event.target.value)}
                  placeholder="Dimitri"
                  className="mt-4 w-full max-w-xs rounded-2xl border border-black/10 bg-cream/70 px-4 py-3 outline-none focus:border-moss"
                />
              </div>
              <GroupRanking votes={votes} onSubmit={handleVoteSubmit} voterName={voterName} />
              <SummerDateVoting dateVotes={dateVotes} onSubmit={handleDateVoteSubmit} voterName={voterName} />
              <ImportedStaysBoard
                listings={listings}
                onAssignDestination={handleAssignDestination}
                onRemoveListing={handleRemoveListing}
              />
              {destinations.map((destination, index) => {
                const imageUrl =
                  photos[destination.id] || destination.heroImage;
                return (
                  <div key={destination.id} className="relative">
                    {listingCountByDestination[destination.id] ? (
                      <div className="mb-3 ml-auto w-fit rounded-full border border-black/10 bg-warm px-3 py-2 font-mono text-[11px] uppercase tracking-[0.22em] text-stone">
                        {listingCountByDestination[destination.id]} saved stay
                        {listingCountByDestination[destination.id] > 1 ? 's' : ''}
                      </div>
                    ) : null}
                    <DestinationCard
                      destination={destination}
                      imageUrl={imageUrl}
                      isReversed={index % 2 === 1}
                      isCollapsed={collapsedCards[destination.id]}
                      onToggle={() =>
                        setCollapsedCards((current) => ({
                          ...current,
                          [destination.id]: !current[destination.id],
                        }))
                      }
                      onEditPhoto={handlePhotoEdit}
                      savedListings={listingsByDestination[destination.id] || []}
                      onAssignDestination={handleAssignDestination}
                      onBrowseAllStays={(selectedDestination) =>
                        setStayBrowserDestinationId(selectedDestination.id)
                      }
                    />
                  </div>
                );
              })}
            </div>
          ) : null}

          {activeTab === 'Compare' ? <CompareTable /> : null}

          {activeTab === 'Saved Stays' ? (
            <SavedStays
              listings={listings}
              onOpenModal={() => setModalOpen(true)}
              onRemoveListing={handleRemoveListing}
              onAssignDestination={handleAssignDestination}
              repoSyncMessage={repoSyncMessage}
            />
          ) : null}
        </section>
      </main>

      <footer className="bg-ink px-6 py-6 text-center font-mono text-xs uppercase tracking-[0.22em] text-warm/80">
        Curated for Dimitri · Summer 2026 · Distances from Seattle / North Bend area
      </footer>

      <ListingModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleAddListing}
      />

      <StayBrowserModal
        open={Boolean(activeStayBrowserDestination)}
        destination={activeStayBrowserDestination}
        listings={
          activeStayBrowserDestination
            ? listingsByDestination[activeStayBrowserDestination.id] || []
            : []
        }
        onClose={() => setStayBrowserDestinationId(null)}
        onAssignDestination={handleAssignDestination}
      />

      {showTopButton ? (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-6 right-6 rounded-full border border-black/10 bg-warm px-4 py-3 text-sm shadow-editorial"
        >
          ↑ Top
        </button>
      ) : null}
    </div>
  );
}
