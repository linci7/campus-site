/**
 * 福信新生攻略 - 主逻辑
 */
(function () {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  function imgTag(src, alt, fallback, attrs = '') {
    return `<img src="${src || fallback}" alt="${alt || ''}" loading="lazy" ${attrs}
      onerror="this.onerror=null;this.src='${fallback}'">`;
  }

  // 咨询条 HTML
  function askBar(dark) {
    const cls = dark ? 'section-ask on-dark' : 'section-ask';
    return `<div class="${cls}">
      有其他问题可以咨询学长 💬
      <span class="ask-sep">|</span>
      微信：<strong>linci7</strong>
      <span class="ask-sep">|</span>
      手机：<strong>17350910159</strong>
    </div>`;
  }

  async function loadData() {
    try {
      const saved = localStorage.getItem('campus-site-data');
      if (saved) return JSON.parse(saved);
      const r = await fetch('site-data.json');
      return await r.json();
    } catch (e) { console.error('加载失败', e); return null; }
  }

  // ========== 导航 ==========
  function renderNav(d) {
    const links = $('#navLinks');
    links.innerHTML = d.nav.map(n => `<a href="#${n.target}">${n.label}</a>`).join('');

    const burger = $('#navBurger');
    burger.addEventListener('click', () => {
      burger.classList.toggle('open');
      links.classList.toggle('open');
    });
    links.addEventListener('click', e => {
      if (e.target.tagName === 'A') { burger.classList.remove('open'); links.classList.remove('open'); }
    });

    const navLinks = $$('a', links);
    const sections = d.nav.map(n => $(`#${n.target}`)).filter(Boolean);

    window.addEventListener('scroll', () => {
      $('#nav').classList.toggle('scrolled', window.scrollY > 50);
      $('#toTop').classList.toggle('show', window.scrollY > 500);

      let cur = '';
      for (const s of sections) { if (s.offsetTop - 80 <= window.scrollY) cur = s.id; }
      navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${cur}`));
    });

    $('#toTop').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  // ========== Hero ==========
  function renderHero(d) {
    const bg = $('#heroBg');
    const slides = d.hero;
    let idx = 0;

    function setBg(i) {
      const s = slides[i];
      bg.style.backgroundImage = `url(${s.image || s.fallback})`;
    }
    setBg(0);
    setInterval(() => { idx = (idx + 1) % slides.length; setBg(idx); }, 5000);

    $('#heroTitle').textContent = d.site.slogan;
    $('#heroSub').textContent = d.site.subtitle;
    $('#heroNote').textContent = d.site.heroNote;

    // 广告
    if (d.ads.enabled && d.ads.heroFloat.enabled) {
      const el = $('#heroAd');
      el.classList.add('show');
      el.innerHTML = `<div class="hero-ad-card">
        <span class="ad-tag">推广</span>
        <h4>${d.ads.heroFloat.title}</h4>
        <p>${d.ads.heroFloat.subtitle}</p>
        <a href="${d.ads.heroFloat.link}" target="_blank">了解详情</a>
      </div>`;
    }
  }

  // ========== 校园环境 ==========
  function renderCampus(d) {
    const c = d.campus;
    $('#campusTitle').textContent = c.title;
    $('#campusSub').textContent = c.subtitle;

    const ban = $('#campusBanner');
    if (d.ads.enabled && d.ads.campusBanner.enabled) {
      ban.classList.add('show');
      ban.innerHTML = `<div class="campus-banner-inner">
        ${imgTag(d.ads.campusBanner.image || d.ads.campusBanner.fallback, '广告', d.ads.campusBanner.fallback)}
        <div><h4>${d.ads.campusBanner.title} <span class="ad-label">推广</span></h4>
        <p>${d.ads.campusBanner.subtitle}</p></div>
        <a href="${d.ads.campusBanner.link}" class="ad-cta" target="_blank">了解更多</a>
      </div>`;
    }

    $('#campusGrid').innerHTML = c.cards.map((card, i) => `
      <div class="campus-card fade-up" data-gallery="campus" data-idx="${i}">
        <div class="campus-card-img">
          ${imgTag(card.image, card.title, card.fallback)}
          ${card.tag ? `<span class="campus-card-tag">${card.tag}</span>` : ''}
        </div>
        <div class="campus-card-body">
          <h3>${card.title}</h3>
          <p>${card.desc}</p>
        </div>
      </div>
    `).join('');

    // 咨询条
    const grid = $('#campusGrid');
    grid.insertAdjacentHTML('afterend', askBar(false));

    grid.addEventListener('click', e => {
      const card = e.target.closest('.campus-card');
      if (!card) return;
      const imgs = c.cards.map(x => ({ src: x.image || x.fallback, fallback: x.fallback, cap: `${x.title} · ${x.desc}` }));
      openLB(imgs, +card.dataset.idx);
    });
  }

  // ========== 宿舍 ==========
  function renderDorm(d) {
    const rooms = d.dormitory.rooms;
    $('#dormTitle').textContent = d.dormitory.title;
    $('#dormSub').textContent = d.dormitory.subtitle;

    const tabs = $('#dormTabs');
    const panels = $('#dormPanels');

    tabs.innerHTML = rooms.map((r, i) =>
      `<button class="dorm-tab ${i === 0 ? 'active' : ''}" data-room="${r.id}">${r.name}</button>`
    ).join('');

    panels.innerHTML = rooms.map((r, i) => `
      <div class="dorm-panel ${i === 0 ? 'active' : ''}" data-room="${r.id}">
        <div class="dorm-info">
          <h3>${r.name}</h3>
          <p>${r.desc}</p>
          ${r.tip ? `<div class="dorm-tip">💡 ${r.tip}</div>` : ''}
          <div class="dorm-facs">${r.facilities.map(f => `<span class="dorm-fac">${f}</span>`).join('')}</div>
          <div class="dorm-ad-tag ${d.ads.enabled && d.ads.dormTag.enabled ? 'show' : ''}">
            📶 <a href="${d.ads.dormTag?.link || '#'}" target="_blank">${d.ads.dormTag?.text || ''}</a>
            <span class="ad-label">推广</span>
          </div>
        </div>
        <div class="dorm-images">
          ${r.images.map((img, j) => `
            <div class="dorm-img" data-room="${r.id}" data-idx="${j}">
              ${imgTag(img.image, img.alt, img.fallback)}
              <div class="dorm-img-cap">${img.alt}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `).join('');

    // 咨询条
    panels.insertAdjacentHTML('afterend', askBar(false));

    tabs.addEventListener('click', e => {
      const btn = e.target.closest('.dorm-tab');
      if (!btn) return;
      $$('.dorm-tab', tabs).forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      $$('.dorm-panel', panels).forEach(p => p.classList.toggle('active', p.dataset.room === btn.dataset.room));
    });

    panels.addEventListener('click', e => {
      const card = e.target.closest('.dorm-img');
      if (!card) return;
      const room = rooms.find(r => r.id === card.dataset.room);
      if (!room) return;
      const imgs = room.images.map(img => ({ src: img.image || img.fallback, fallback: img.fallback, cap: img.alt }));
      openLB(imgs, +card.dataset.idx);
    });
  }

  // ========== 食堂 ==========
  function renderCanteen(d) {
    const c = d.canteen;
    $('#canteenTitle').textContent = c.title;
    $('#canteenSub').textContent = c.subtitle;

    $('#canteenGrid').innerHTML = c.items.map(item => `
      <div class="canteen-card fade-up">
        ${imgTag(item.image, item.name, item.fallback)}
        <div class="canteen-card-body">
          <h4>${item.name} <span class="price">${item.price}</span></h4>
          <p>${item.desc}</p>
          <div class="stall">📍 ${item.stall}</div>
        </div>
      </div>
    `).join('');

    const side = $('#canteenSide');
    if (d.ads.enabled && d.ads.canteenSidebar.enabled) {
      side.classList.add('show');
      side.innerHTML = `<div class="side-ad">
        <span class="ad-label">推广</span>
        ${imgTag(d.ads.canteenSidebar.image || d.ads.canteenSidebar.fallback, '广告', d.ads.canteenSidebar.fallback)}
        <h4>${d.ads.canteenSidebar.title}</h4>
        <p>${d.ads.canteenSidebar.subtitle}</p>
        <a href="${d.ads.canteenSidebar.link}" target="_blank">立即领取</a>
      </div>`;
    }

    // 咨询条
    const layout = $('.canteen-layout');
    layout.insertAdjacentHTML('afterend', askBar(false));
  }

  // ========== 新生攻略 ==========
  function renderTips(d) {
    const t = d.tips;
    $('#tipsTitle').textContent = t.title;
    $('#tipsSub').textContent = t.subtitle;

    let cards = t.items.map(item => `
      <div class="tip-card fade-up">
        <div class="tip-icon">${item.icon}</div>
        <h3>${item.title}</h3>
        <p>${item.desc}</p>
        <a href="${item.link || '#'}" class="tip-cta" ${item.link ? 'target="_blank"' : ''}>${item.cta} →</a>
      </div>
    `).join('');

    if (d.ads.enabled && d.ads.tipsCard.enabled) {
      const a = d.ads.tipsCard;
      cards += `<div class="tip-card ad-tip fade-up">
        <span class="ad-badge">推广</span>
        <div class="tip-icon">${a.icon}</div>
        <h3>${a.title}</h3>
        <p>${a.desc}</p>
        <a href="${a.link}" class="tip-cta" target="_blank">${a.cta} →</a>
      </div>`;
    }

    const grid = $('#tipsGrid');
    grid.innerHTML = cards;
    // 咨询条（深色背景用 on-dark）
    grid.insertAdjacentHTML('afterend', askBar(true));
  }

  // ========== 周边 ==========
  function renderSur(d) {
    const s = d.surroundings;
    $('#surTitle').textContent = s.title;
    $('#surSub').textContent = s.subtitle;

    let cards = s.places.map(p => `
      <div class="sur-card fade-up">
        <div class="sur-card-img">${imgTag(p.image, p.name, p.fallback)}</div>
        <div class="sur-card-body"><h3>${p.name}</h3><p>${p.desc}</p></div>
      </div>
    `).join('');

    if (d.ads.enabled && d.ads.surroundingsCard?.enabled) {
      const a = d.ads.surroundingsCard;
      cards += `<div class="sur-card ad-card fade-up">
        <span class="ad-badge">推广</span>
        <h3>${a.title}</h3>
        <p>${a.desc}</p>
        <a href="${a.link}" target="_blank">了解详情</a>
      </div>`;
    }

    const grid = $('#surGrid');
    grid.innerHTML = cards;
    grid.insertAdjacentHTML('afterend', askBar(false));
  }

  // ========== 页脚 ==========
  function renderFooter(d) {
    $('#footerWechat').textContent = d.contact.wechat;
    $('#footerPhone').textContent = d.contact.phone;
    $('#footerCopy').textContent = d.site.footerText;
  }

  // ========== 移动端广告 ==========
  function renderMobileAd(d) {
    if (!d.ads.enabled || !d.ads.mobileBottom.enabled) return;
    const el = $('#mobileAd');
    el.classList.add('show');
    el.innerHTML = `<div class="mobile-ad-inner">
      <div class="ma-text"><h4>${d.ads.mobileBottom.text} <span class="ad-label">推广</span></h4><p>点击查看详情</p></div>
      <a href="${d.ads.mobileBottom.link}" class="ma-cta" target="_blank">去看看</a>
      <button class="ma-close" onclick="this.closest('.mobile-ad').style.display='none'">×</button>
    </div>`;
    const mq = window.matchMedia('(max-width:768px)');
    const check = e => { el.style.display = e.matches ? 'block' : 'none'; };
    mq.addEventListener('change', check);
    check(mq);
  }

  // ========== 灯箱 ==========
  let lbImgs = [], lbIdx = 0;
  function openLB(imgs, idx) {
    lbImgs = imgs; lbIdx = idx; updateLB();
    $('#lightbox').classList.add('show');
    document.body.style.overflow = 'hidden';
  }
  function closeLB() {
    $('#lightbox').classList.remove('show');
    document.body.style.overflow = '';
  }
  function updateLB() {
    const img = lbImgs[lbIdx];
    const el = $('#lbImg');
    el.src = img.src;
    el.onerror = function () { this.onerror = null; this.src = img.fallback; };
    $('#lbCap').textContent = img.cap || '';
  }
  function initLB() {
    $('#lbClose').addEventListener('click', closeLB);
    $('#lbPrev').addEventListener('click', () => { lbIdx = (lbIdx - 1 + lbImgs.length) % lbImgs.length; updateLB(); });
    $('#lbNext').addEventListener('click', () => { lbIdx = (lbIdx + 1) % lbImgs.length; updateLB(); });
    $('#lightbox').addEventListener('click', e => { if (e.target === e.currentTarget) closeLB(); });
    document.addEventListener('keydown', e => {
      if (!$('#lightbox').classList.contains('show')) return;
      if (e.key === 'Escape') closeLB();
      if (e.key === 'ArrowLeft') { lbIdx = (lbIdx - 1 + lbImgs.length) % lbImgs.length; updateLB(); }
      if (e.key === 'ArrowRight') { lbIdx = (lbIdx + 1) % lbImgs.length; updateLB(); }
    });
  }

  // ========== 滚动渐现 ==========
  function initScroll() {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); obs.unobserve(e.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    setTimeout(() => $$('.fade-up').forEach(el => obs.observe(el)), 100);
  }

  // ========== 初始化 ==========
  async function init() {
    const d = await loadData();
    if (!d) {
      document.body.innerHTML = '<div style="text-align:center;padding:100px 20px;color:#888;">加载失败，请检查 site-data.json</div>';
      return;
    }
    renderNav(d);
    renderHero(d);
    renderCampus(d);
    renderDorm(d);
    renderCanteen(d);
    renderTips(d);
    renderSur(d);
    renderFooter(d);
    renderMobileAd(d);
    initLB();
    initScroll();
    console.log('🎓 福信新生攻略加载完成');
  }

  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
