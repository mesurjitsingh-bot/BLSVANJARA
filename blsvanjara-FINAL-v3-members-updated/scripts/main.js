async function loadJSON(path){
  const res = await fetch(path);
  if(!res.ok) throw new Error(`Failed to load ${path}`);
  return await res.json();
}

function escapeHtml(s){
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

async function renderPrograms(){
  const container = document.querySelector('#programsList');
  const programs = await loadJSON('data/programs.json');
  container.innerHTML = '';
  programs.forEach(p => {
    const div = document.createElement('div');
    div.innerHTML = `
      <div class="badge">📅 ${escapeHtml(p.date)} • ${escapeHtml(p.location)}</div>
      <div class="programTitle"><strong>${escapeHtml(p.title)}</strong></div>
      <p class="small">${escapeHtml(p.details || '')}</p>
      <a class="btn" href="#contact" style="width:max-content">More Info Coming Soon</a>
    `;
    container.appendChild(div);
  });
}

async function renderMembers() {
  try {
    const data = await loadJSON('data/members.json');

    // Backward compatible: data can be an array or an object with fiveSinghs/members.
    const fiveSinghs = Array.isArray(data) ? [] : (data.fiveSinghs || []);
    const members = Array.isArray(data) ? data : (data.members || []);

    const membersShort = document.getElementById('membersShort');
    const membersAll = document.getElementById('membersAll');
    const fiveGrid = document.getElementById('fiveSinghsGrid');

    const memberItemHtml = (m) => {
      const name = escapeHtml(m.name || '');
      const role = m.role ? ` <span class="muted">(${escapeHtml(m.role)})</span>` : '';
      const state = m.state ? ` <span class="badge">${escapeHtml(m.state)}</span>` : '';
      return `<li>${name}${role}${state}</li>`;
    };

    // Render Mukh Sevadar (top)
    if (fiveGrid) {
      fiveGrid.innerHTML = '';
      fiveSinghs.forEach((m) => {
        const card = document.createElement('div');
        card.className = 'memberCard';
        const name = escapeHtml(m.name || '');
        const phone = m.phone ? `<div class="memberMeta">${escapeHtml(m.phone)}</div>` : '';
        card.innerHTML = `<div class="memberName">${name}</div>${phone}`;
        fiveGrid.appendChild(card);
      });
    }

    // Sort other members alphabetically
    const sorted = [...members].sort((a, b) => (a.name || '').localeCompare(b.name || ''));

    if (membersShort) {
      membersShort.innerHTML = sorted.slice(0, 8).map(memberItemHtml).join('');
    }
    if (membersAll) {
      membersAll.innerHTML = sorted.map(memberItemHtml).join('');
    }

  } catch (e) {
    console.error('Failed to load members:', e);
  }
}


async function renderGallery() {
  const grid = document.getElementById('galleryGrid');
  if (!grid) return;

  try {
    const data = await loadJSON('data/gallery.json');
    const items = Array.isArray(data) ? data : (data.photos || []);
    if (!Array.isArray(items) || items.length === 0) {
      grid.innerHTML = '<p class="muted">Gallery updates will appear here.</p>';
      return;
    }

    grid.innerHTML = '';
    items.forEach((item, idx) => {
      const src = item.src;
      const thumb = item.thumb || item.src;
      if (!src) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'galleryItem';
      btn.style.backgroundImage = `url(${thumb})`;
      btn.setAttribute('aria-label', item.caption ? item.caption : `Gallery photo ${idx + 1}`);
      btn.dataset.full = src;
      btn.dataset.caption = item.caption || '';
      grid.appendChild(btn);
    });

    setupGalleryLightbox();
  } catch (e) {
    console.error('Failed to load gallery:', e);
    grid.innerHTML = '<p class="muted">Unable to load gallery at the moment.</p>';
  }
}

function setupGalleryLightbox() {
  const grid = document.getElementById('galleryGrid');
  const lightbox = document.getElementById('lightbox');
  const img = document.getElementById('lightboxImg');
  const caption = document.getElementById('lightboxCaption');
  const closeBtn = document.querySelector('.lightboxClose');

  if (!grid || !lightbox || !img || !closeBtn) return;

  const close = () => {
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    img.src = '';
    caption.textContent = '';
  };

  closeBtn.onclick = close;
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox.classList.contains('open')) close();
  });

  grid.addEventListener('click', (e) => {
    const target = e.target.closest('.galleryItem');
    if (!target) return;
    img.src = target.dataset.full;
    caption.textContent = target.dataset.caption || '';
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
  });
}

// July RSVP auto-hide after the program window ends.
// Update these dates any time you need a new RSVP window.
const RSVP_END_DATE = '2026-08-01'; // YYYY-MM-DD (RSVP hidden on/after this date)

function setupRsvp() {
  const section = document.getElementById('rsvp');
  if (!section) return;

  const openWrap = document.getElementById('rsvpOpen');
  const closedWrap = document.getElementById('rsvpClosed');
  const form = section.querySelector('form[name="july-rsvp"]');
  const success = document.getElementById('rsvpSuccess');

  const now = new Date();
  const end = new Date(RSVP_END_DATE + 'T00:00:00');
  const isClosed = now >= end;

  if (isClosed) {
    // After July 31: hide RSVP entirely (section + nav links)
    section.style.display = 'none';
    document.querySelectorAll('a[href="#rsvp"]').forEach(a => (a.style.display = 'none'));

    // If you prefer showing a "RSVP closed" message instead of hiding, comment out the lines
    // above and uncomment the two lines below.
    // if (openWrap) openWrap.style.display = 'none';
    // if (closedWrap) closedWrap.style.display = 'block';
    return;
  }

  if (!form) return;

  // Small UX helper: if someone selects "Not Going", we don't need hotel.
  const statusEl = form.querySelector('select[name="status"]');
  const countEl = form.querySelector('#rsvpCount');
  const hotelEl = form.querySelector('select[name="hotel_needed"]');

  function syncRsvpFields() {
    const status = statusEl ? String(statusEl.value || '') : '';
    const isNotGoing = status.toLowerCase().includes('not');

    if (countEl) {
      // Allow 0 guests when not attending.
      if (isNotGoing && Number(countEl.value) > 0) countEl.value = '0';
      if (!isNotGoing && Number(countEl.value) === 0) countEl.value = '1';
    }

    if (hotelEl) {
      if (isNotGoing) {
        hotelEl.value = 'No';
        hotelEl.setAttribute('disabled', 'disabled');
      } else {
        hotelEl.removeAttribute('disabled');
        if (!hotelEl.value) hotelEl.value = '';
      }
    }
  }

  if (statusEl) statusEl.addEventListener('change', syncRsvpFields);
  syncRsvpFields();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData(form);
      await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(formData).toString()
      });

      form.reset();
      const count = document.getElementById('rsvpCount');
      if (count) count.value = '1';

      if (success) success.style.display = 'block';
      form.style.display = 'none';
    } catch (err) {
      console.error('RSVP submit failed:', err);
      alert('Sorry — we could not submit your RSVP. Please try again.');
    }
  });
}


function setupMemberModal(){
  const modal = document.querySelector('#memberModal');
  const openBtn = document.querySelector('#viewAllMembers');
  const closeBtn = document.querySelector('#closeMembers');
  if(!modal || !openBtn || !closeBtn) return;

  openBtn.addEventListener('click', () => modal.showModal());
  closeBtn.addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => {
    const rect = modal.getBoundingClientRect();
    if(e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom){
      modal.close();
    }
  });
}

function setupForm(){
  // Netlify handles the POST. We only show a tiny "Submitting..." message.
  const form = document.querySelector('#joinForm');
  const success = document.querySelector('#joinSuccess');
  if(!form || !success) return;

  form.addEventListener('submit', () => {
    success.style.display = 'block';
    success.textContent = 'Submitting...';
  });
}

// -----------------------------
// Live Kirtan (Facebook/YouTube)
// -----------------------------
// On a static site, we can't reliably call Facebook/YouTube APIs directly (CORS + auth).
// We do a best-effort "auto check" by fetching the public pages through r.jina.ai (a
// read-only text proxy) and looking for "live now" signals. If we can extract a live
// video ID, we swap the play card with an embedded player automatically.

const LIVE = {
  facebookPage: 'https://www.facebook.com/share/1AWyKw8hp7/?mibextid=wwXIfr',
  youtubeChannel: 'https://www.youtube.com/@babalakhishahjivanjarausasikhs'
};

function setBadge(el, state, text){
  if(!el) return;
  el.classList.remove('isLive','isOff','isChecking');
  el.classList.add(state);
  el.textContent = text;
}

async function fetchTextViaJina(url){
  const proxied = `https://r.jina.ai/${url}`;
  const res = await fetch(proxied, { cache: 'no-store' });
  if(!res.ok) throw new Error(`Live check failed: ${res.status}`);
  return await res.text();
}

function extractYouTubeLiveVideoId(html){
  // Common signals on the /live page when a live is running.
  const isLive = /\"isLiveNow\"\s*:\s*true/i.test(html) || /isLiveNow\":true/i.test(html);
  if(!isLive) return null;

  // Try to pull a watch?v=VIDEOID from the page.
  const m1 = html.match(/watch\?v=([a-zA-Z0-9_-]{11})/);
  if(m1) return m1[1];
  return null;
}

function extractFacebookLiveVideoUrl(html){
  // Best effort: look for a permalink URL that contains /videos/ or a fb.watch short link.
  const liveHint = /\"is_live\"\s*:\s*true/i.test(html) || /\"isLive\"\s*:\s*true/i.test(html);
  if(!liveHint) return null;

  const mVid = html.match(/https:\/\/www\.facebook\.com\/[^\s\"']+\/videos\/[^\s\"']+/i);
  if(mVid) return mVid[0].replace(/\\u0026/g, '&');

  const mWatch = html.match(/https:\/\/fb\.watch\/[^\s\"']+/i);
  if(mWatch) return mWatch[0].replace(/\\u0026/g, '&');

  return null;
}

function embedYouTubeLive(videoId){
  const box = document.getElementById('ytMedia');
  if(!box || !videoId) return;

  // Replace the clickable overlay with an actual embedded player.
  box.classList.add('isLiveEmbed');
  box.innerHTML = `
    <iframe
      class="liveFrame"
      title="YouTube Live"
      src="https://www.youtube.com/embed/${videoId}?autoplay=0&mute=0&rel=0"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowfullscreen
      loading="lazy"></iframe>
  `;
}

function embedFacebookLive(videoUrl){
  const box = document.getElementById('fbMedia');
  if(!box || !videoUrl) return;

  const plugin = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(videoUrl)}&show_text=0&width=560`;
  box.classList.add('isLiveEmbed');
  box.innerHTML = `
    <iframe
      class="liveFrame"
      title="Facebook Live"
      src="${plugin}"
      scrolling="no"
      frameborder="0"
      allowfullscreen="true"
      allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
      loading="lazy"></iframe>
  `;
}

function restoreLiveCardsIfNeeded(){
  // If we previously embedded but the stream ended, restore the original play cards.
  const fb = document.getElementById('fbMedia');
  const yt = document.getElementById('ytMedia');

  if(fb && fb.classList.contains('isLiveEmbed')){
    fb.classList.remove('isLiveEmbed');
    fb.innerHTML = `
      <div class="liveShade" aria-hidden="true"></div>
      <a class="liveOverlay" href="${LIVE.facebookPage}" target="_blank" rel="noopener">
        <div class="playBtn" aria-hidden="true">▶</div>
        <div class="liveHint">Tap to watch on Facebook</div>
      </a>
    `;
  }

  if(yt && yt.classList.contains('isLiveEmbed')){
    yt.classList.remove('isLiveEmbed');
    yt.innerHTML = `
      <div class="liveShade" aria-hidden="true"></div>
      <a class="liveOverlay" href="${LIVE.youtubeChannel}" target="_blank" rel="noopener">
        <div class="playBtn" aria-hidden="true">▶</div>
        <div class="liveHint">Tap to watch on YouTube</div>
      </a>
    `;
  }
}

async function checkLiveOnce(){
  const fbBadge = document.getElementById('fbBadge');
  const ytBadge = document.getElementById('ytBadge');
  setBadge(fbBadge, 'isChecking', 'Checking…');
  setBadge(ytBadge, 'isChecking', 'Checking…');

  // YouTube
  try{
    const ytHtml = await fetchTextViaJina(`${LIVE.youtubeChannel}/live`);
    const ytId = extractYouTubeLiveVideoId(ytHtml);
    if(ytId){
      setBadge(ytBadge, 'isLive', '🔴 LIVE NOW');
      embedYouTubeLive(ytId);
    }else{
      setBadge(ytBadge, 'isOff', 'Offline');
    }
  }catch(err){
    console.warn(err);
    setBadge(ytBadge, 'isOff', 'Open link');
  }

  // Facebook (best-effort)
  try{
    const fbHtml = await fetchTextViaJina(LIVE.facebookPage);
    const fbUrl = extractFacebookLiveVideoUrl(fbHtml);
    if(fbUrl){
      setBadge(fbBadge, 'isLive', '🔴 LIVE NOW');
      embedFacebookLive(fbUrl);
    }else{
      setBadge(fbBadge, 'isOff', 'Offline');
    }
  }catch(err){
    console.warn(err);
    setBadge(fbBadge, 'isOff', 'Open link');
  }

  // If neither is live and we previously embedded something, restore cards.
  const fbIsLive = fbBadge && fbBadge.classList.contains('isLive');
  const ytIsLive = ytBadge && ytBadge.classList.contains('isLive');
  if(!fbIsLive && !ytIsLive){
    restoreLiveCardsIfNeeded();
  }
}

function setupLiveAutoCheck(){
  const fbBadge = document.getElementById('fbBadge');
  const ytBadge = document.getElementById('ytBadge');
  if(!fbBadge || !ytBadge) return; // Live section not on this page.

  // Initial check
  checkLiveOnce();

  // Auto-check every 60 seconds (no page reload needed).
  setInterval(() => {
    // Avoid doing network calls while the tab isn't visible.
    if(document.hidden) return;
    checkLiveOnce();
  }, 60000);
}


function setupMobileMenu(){
  const menuBtn = document.querySelector('.mobileMenuBtn');
  const menu = document.getElementById('mobileMenu');
  const overlay = document.getElementById('mobileMenuOverlay');
  if(!menuBtn || !menu || !overlay) return;

  const closeBtn = menu.querySelector('.mobileMenuClose');

  const openMenu = () => {
    document.body.classList.add('mobileMenuOpen');
    menuBtn.setAttribute('aria-expanded','true');
    menu.setAttribute('aria-hidden','false');
  };

  const closeMenu = () => {
    document.body.classList.remove('mobileMenuOpen');
    menuBtn.setAttribute('aria-expanded','false');
    menu.setAttribute('aria-hidden','true');
  };

  menuBtn.addEventListener('click', () => {
    if(document.body.classList.contains('mobileMenuOpen')) closeMenu();
    else openMenu();
  });

  overlay.addEventListener('click', closeMenu);
  if(closeBtn) closeBtn.addEventListener('click', closeMenu);

  // Close on any link click
  menu.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      closeMenu();
    });
  });

  // Close on ESC
  document.addEventListener('keydown', (e) => {
    if(e.key === 'Escape') closeMenu();
  });

  // If user resizes to desktop, ensure it's closed
  window.addEventListener('resize', () => {
    if(window.innerWidth > 900) closeMenu();
  });
}


document.addEventListener('DOMContentLoaded', async () => {
  try{
    await Promise.all([renderPrograms(), renderMembers(), renderGallery()]);
  }catch(err){
    console.error(err);
  }
  setupMemberModal();
  setupForm();
  setupRsvp();
    setupLiveAutoCheck();
    setupMobileMenu();
});
