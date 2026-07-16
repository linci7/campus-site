/**
 * 校园招生导览网站 - 主逻辑
 * 从 site-data.json 加载数据并渲染页面
 */

(function () {
  'use strict';

  // ========== 工具函数 ==========
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  function imgSrc(item) {
    // 优先用本地图片，加载失败则用 fallback
    return item.image || item.fallback || '';
  }

  function createImg(src, alt, fallback) {
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.alt = alt || '';
    if (fallback) {
      img.onerror = function () {
        this.onerror = null;
        this.src = fallback;
      };
    }
    img.src = src;
    return img;
  }

  // ========== 数据加载 ==========
  async function loadData() {
    try {
      // 先检查 localStorage 是否有管理端保存的数据
      const saved = localStorage.getItem('campus-site-data');
      if (saved) {
        return JSON.parse(saved);
      }
      const resp = await fetch('site-data.json');
      if (!resp.ok) throw new Error('Failed to load data');
      return await resp.json();
    } catch (e) {
      console.error('加载数据失败:', e);
      return null;
    }
  }

  // ========== 导航栏 ==========
  function renderNav(data) {
    const links = $('#navLinks');
    const ad = $('#navAd');
    const schoolName = $('#navSchoolName');

    schoolName.textContent = data.site.schoolName;

    // 导航链接
    links.innerHTML = data.nav.map(item =>
      `<a href="#${item.target}">${item.label}</a>`
    ).join('');

    // 导航广告
    if (data.ads.enabled && data.ads.navBanner.enabled) {
      ad.innerHTML = `
        <a href="${data.ads.navBanner.link}" class="ad-tag" target="_blank" rel="noopener">
          📢 ${data.ads.navBanner.text} <span class="ad-label">推广</span>
        </a>`;
    }

    // 移动端菜单
    const toggle = $('#navToggle');
    toggle.addEventListener('click', () => {
      toggle.classList.toggle('open');
      links.classList.toggle('open');
    });

    // 点击链接关闭菜单
    links.addEventListener('click', (e) => {
      if (e.target.tagName === 'A') {
        toggle.classList.remove('open');
        links.classList.remove('open');
      }
    });

    // 滚动高亮 & 导航栏样式
    const navLinks = $$('a', links);
    const sections = data.nav.map(n => $(`#${n.target}`)).filter(Boolean);

    window.addEventListener('scroll', () => {
      const navbar = $('#navbar');
      navbar.classList.toggle('scrolled', window.scrollY > 50);

      // 回到顶部按钮
      const btn = $('#backToTop');
      btn.classList.toggle('show', window.scrollY > 600);

      // 高亮当前板块
      let current = '';
      for (const sec of sections) {
        if (sec.offsetTop - 100 <= window.scrollY) {
          current = sec.id;
        }
      }
      navLinks.forEach(a => {
        a.classList.toggle('active', a.getAttribute('href') === `#${current}`);
      });
    });

    // 回到顶部
    $('#backToTop').addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ========== Hero 轮播 ==========
  function renderHero(data) {
    const slider = $('#heroSlider');
    const dots = $('#heroDots');
    const titleEl = $('#heroTitle');
    const subEl = $('#heroSubtitle');

    titleEl.textContent = data.site.slogan;
    subEl.textContent = data.site.subtitle;

    // 轮播图
    slider.innerHTML = data.hero.map((h, i) =>
      `<div class="hero-slide ${i === 0 ? 'active' : ''}">
        ${createImg(h.fallback || h.image, h.alt, h.fallback).outerHTML}
      </div>`
    ).join('');

    // 修复：重新设置图片 src（因为 outerHTML 不会触发 onerror）
    const slides = $$('.hero-slide', slider);
    slides.forEach((slide, i) => {
      const img = $('img', slide);
      const h = data.hero[i];
      if (img && h) {
        img.onerror = function () {
          this.onerror = null;
          if (h.fallback) this.src = h.fallback;
        };
        img.src = h.image || h.fallback;
      }
    });

    // 指示器
    dots.innerHTML = data.hero.map((_, i) =>
      `<div class="hero-dot ${i === 0 ? 'active' : ''}" data-index="${i}"></div>`
    ).join('');

    // 轮播逻辑
    let current = 0;
    const total = data.hero.length;

    function goTo(index) {
      slides[current].classList.remove('active');
      $$('.hero-dot', dots)[current].classList.remove('active');
      current = (index + total) % total;
      slides[current].classList.add('active');
      $$('.hero-dot', dots)[current].classList.add('active');
    }

    let timer = setInterval(() => goTo(current + 1), 4000);

    dots.addEventListener('click', (e) => {
      const dot = e.target.closest('.hero-dot');
      if (dot) {
        clearInterval(timer);
        goTo(parseInt(dot.dataset.index));
        timer = setInterval(() => goTo(current + 1), 4000);
      }
    });

    // Hero 广告浮窗
    const floatAd = $('#heroAdFloat');
    if (data.ads.enabled && data.ads.heroFloat.enabled) {
      floatAd.classList.add('show');
      floatAd.innerHTML = `
        <div class="hero-ad-card">
          <span class="ad-badge">推广</span>
          <h4>${data.ads.heroFloat.title}</h4>
          <p>${data.ads.heroFloat.subtitle}</p>
          <a href="${data.ads.heroFloat.link}" class="ad-cta" target="_blank" rel="noopener">了解详情</a>
        </div>`;
    }
  }

  // ========== 校园环境 ==========
  function renderCampus(data) {
    const grid = $('#campusGrid');
    const ad = $('#campusAd');

    $('#campusTitle').textContent = `🏫 ${data.campus.title}`;
    $('#campusSubtitle').textContent = data.campus.subtitle;

    // 广告横幅
    if (data.ads.enabled && data.ads.campusBanner.enabled) {
      ad.classList.add('show');
      ad.innerHTML = `
        <div class="ad-banner-inner">
          <img class="ad-img" src="${data.ads.campusBanner.image || data.ads.campusBanner.fallback}" alt="广告">
          <div class="ad-text">
            <h4>${data.ads.campusBanner.title} <span class="ad-label">推广</span></h4>
            <p>${data.ads.campusBanner.subtitle}</p>
          </div>
          <a href="${data.ads.campusBanner.link}" class="ad-cta-btn" target="_blank" rel="noopener">了解更多</a>
        </div>`;
    }

    // 卡片
    grid.innerHTML = data.campus.cards.map((card, i) => `
      <div class="campus-card fade-in" data-gallery="campus" data-index="${i}">
        <div class="campus-card-img">
          <img src="${card.image || card.fallback}" alt="${card.title}" loading="lazy"
               onerror="this.onerror=null;this.src='${card.fallback}'">
        </div>
        <div class="campus-card-body">
          <h3>${card.title}</h3>
          <p>${card.desc}</p>
        </div>
      </div>
    `).join('');

    // 点击放大
    grid.addEventListener('click', (e) => {
      const card = e.target.closest('.campus-card');
      if (card) {
        const idx = parseInt(card.dataset.index);
        openLightbox(data.campus.cards.map(c => ({
          src: c.image || c.fallback,
          fallback: c.fallback,
          caption: `${c.title} - ${c.desc}`
        })), idx);
      }
    });
  }

  // ========== 宿舍生活 ==========
  function renderDormitory(data) {
    const tabs = $('#dormTabs');
    const content = $('#dormContent');

    $('#dormTitle').textContent = `🏠 ${data.dormitory.title}`;
    $('#dormSubtitle').textContent = data.dormitory.subtitle;

    const rooms = data.dormitory.rooms;

    // Tabs
    tabs.innerHTML = rooms.map((room, i) =>
      `<button class="dorm-tab ${i === 0 ? 'active' : ''}" data-room="${room.id}">${room.name}</button>`
    ).join('');

    // Panels
    content.innerHTML = rooms.map((room, i) => `
      <div class="dorm-panel ${i === 0 ? 'active' : ''}" data-room="${room.id}">
        <div class="dorm-info">
          <div class="dorm-desc">
            <h3>${room.name}</h3>
            <p>${room.desc}</p>
            <div class="facilities">
              ${room.facilities.map(f => `<span class="facility-tag">✓ ${f}</span>`).join('')}
            </div>
            ${data.ads.enabled && data.ads.dormTag.enabled ?
              `<div class="dorm-ad-tag">📶 <a href="${data.ads.dormTag.link}" target="_blank" rel="noopener">${data.ads.dormTag.text}</a> <span class="ad-label">推广</span></div>` : ''}
          </div>
        </div>
        <div class="dorm-images">
          ${room.images.map((img, j) => `
            <div class="dorm-img-card" data-room="${room.id}" data-index="${j}">
              <img src="${img.image || img.fallback}" alt="${img.alt}" loading="lazy"
                   onerror="this.onerror=null;this.src='${img.fallback}'">
              <div class="dorm-img-label">${img.alt}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `).join('');

    // Tab 切换
    tabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.dorm-tab');
      if (!btn) return;
      $$('.dorm-tab', tabs).forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
      $$('.dorm-panel', content).forEach(p => {
        p.classList.toggle('active', p.dataset.room === btn.dataset.room);
      });
    });

    // 图片点击放大
    content.addEventListener('click', (e) => {
      const card = e.target.closest('.dorm-img-card');
      if (!card) return;
      const roomId = card.dataset.room;
      const room = rooms.find(r => r.id === roomId);
      if (!room) return;
      const images = room.images.map(img => ({
        src: img.image || img.fallback,
        fallback: img.fallback,
        caption: img.alt
      }));
      openLightbox(images, parseInt(card.dataset.index));
    });
  }

  // ========== 食堂美食 ==========
  function renderCanteen(data) {
    const grid = $('#canteenGrid');
    const sidebar = $('#canteenSidebar');

    $('#canteenTitle').textContent = `🍜 ${data.canteen.title}`;
    $('#canteenSubtitle').textContent = data.canteen.subtitle;

    // 瀑布流卡片
    grid.innerHTML = data.canteen.items.map(item => `
      <div class="canteen-card fade-in">
        <img src="${item.image || item.fallback}" alt="${item.name}" loading="lazy"
             onerror="this.onerror=null;this.src='${item.fallback}'">
        <div class="canteen-card-body">
          <h4>${item.name} <span class="price">${item.price}</span></h4>
          <p>${item.desc}</p>
          <div class="stall">📍 ${item.stall}</div>
        </div>
      </div>
    `).join('');

    // 侧边栏广告
    if (data.ads.enabled && data.ads.canteenSidebar.enabled) {
      sidebar.classList.add('show');
      sidebar.innerHTML = `
        <div class="sidebar-ad">
          <span class="ad-label">推广</span>
          <img src="${data.ads.canteenSidebar.image || data.ads.canteenSidebar.fallback}" alt="广告" loading="lazy"
               onerror="this.onerror=null;this.src='${data.ads.canteenSidebar.fallback}'">
          <h4>${data.ads.canteenSidebar.title}</h4>
          <p>${data.ads.canteenSidebar.subtitle}</p>
          <a href="${data.ads.canteenSidebar.link}" class="ad-cta-btn" target="_blank" rel="noopener">立即领取</a>
        </div>`;
    }
  }

  // ========== 周边商圈 ==========
  function renderSurroundings(data) {
    const grid = $('#surroundGrid');

    $('#surroundTitle').textContent = `🛍️ ${data.surroundings.title}`;
    $('#surroundSubtitle').textContent = data.surroundings.subtitle;

    let cards = data.surroundings.places.map(place => `
      <div class="surround-card fade-in">
        <div class="surround-card-img">
          <img src="${place.image || place.fallback}" alt="${place.name}" loading="lazy"
               onerror="this.onerror=null;this.src='${place.fallback}'">
        </div>
        <div class="surround-card-body">
          <h3>${place.name}</h3>
          <p>${place.desc}</p>
        </div>
      </div>
    `).join('');

    // 广告卡片
    if (data.ads.enabled && data.ads.surroundingsCard.enabled) {
      cards += `
        <div class="surround-card surround-ad-card fade-in">
          <span class="ad-badge-top">推广</span>
          <h3>${data.ads.surroundingsCard.title}</h3>
          <p>${data.ads.surroundingsCard.desc}</p>
          <a href="${data.ads.surroundingsCard.link}" class="ad-cta-btn" target="_blank" rel="noopener">了解详情</a>
        </div>`;
    }

    grid.innerHTML = cards;
  }

  // ========== 报名表单 ==========
  function renderEnroll(data) {
    const form = $('#enrollForm');
    const ad = $('#enrollAd');
    const phone = $('#contactPhone');
    const address = $('#contactAddress');

    $('#enrollSubtitle').textContent = data.enroll.subtitle;
    phone.textContent = data.site.contactPhone;
    address.textContent = data.site.contactAddress;

    // 表单字段
    form.innerHTML = data.enroll.fields.map(field => {
      let input = '';
      if (field.type === 'select') {
        input = `<select name="${field.name}" ${field.required ? 'required' : ''}>
          <option value="">请选择</option>
          ${field.options.map(opt => `<option value="${opt}">${opt}</option>`).join('')}
        </select>`;
      } else if (field.type === 'textarea') {
        input = `<textarea name="${field.name}" placeholder="${field.placeholder}" ${field.required ? 'required' : ''}></textarea>`;
      } else {
        input = `<input type="${field.type}" name="${field.name}" placeholder="${field.placeholder}" ${field.required ? 'required' : ''}>`;
      }
      return `
        <div class="form-group">
          <label>${field.label}${field.required ? '<span class="required">*</span>' : ''}</label>
          ${input}
        </div>`;
    }).join('') + `
      <button type="submit" class="form-submit">🚀 提交报名</button>`;

    // 表单广告
    if (data.ads.enabled && data.ads.formFooter.enabled) {
      ad.classList.add('show');
      ad.innerHTML = `<span class="ad-label">推广</span>
        <a href="${data.ads.formFooter.link}" target="_blank" rel="noopener">${data.ads.formFooter.text}</a>
        <br><small>${data.ads.formFooter.disclaimer}</small>`;
    }

    // 提交处理
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(form);
      const obj = {};
      formData.forEach((v, k) => obj[k] = v);

      // 保存到 localStorage（实际使用时可替换为 API）
      const submissions = JSON.parse(localStorage.getItem('campus-enrollments') || '[]');
      obj.timestamp = new Date().toISOString();
      submissions.push(obj);
      localStorage.setItem('campus-enrollments', JSON.stringify(submissions));

      // 显示成功
      form.innerHTML = `
        <div class="form-success">
          <div class="success-icon">🎉</div>
          <h3>报名成功！</h3>
          <p>招生老师将在24小时内联系你，请保持手机畅通</p>
        </div>`;
    });
  }

  // ========== 页脚 ==========
  function renderFooter(data) {
    $('#footerSchoolName').textContent = data.site.schoolName;
    $('#footerCopyright').textContent = data.site.footerText;
    $('#footerPhone').textContent = data.site.contactPhone;
    $('#footerEmail').textContent = data.site.contactEmail;
    $('#footerAddress').textContent = data.site.contactAddress;
    $('#footerBottomText').textContent = `${data.site.schoolName} · 校园导览 · 招生助手 · 校园经济平台`;

    // 快捷链接
    const links = $('#footerLinks');
    links.innerHTML = data.nav.map(n =>
      `<a href="#${n.target}">${n.label}</a>`
    ).join('');

    // 广告位招租
    const slot = $('#footerAdSlot');
    slot.classList.add('show');
    slot.innerHTML = `<div class="ad-placeholder">📢 广告位招租<br>联系：ad@dream.edu.cn</div>`;
  }

  // ========== 移动端底部广告 ==========
  function renderMobileAd(data) {
    const el = $('#mobileBottomAd');
    if (!data.ads.enabled || !data.ads.mobileBottom.enabled) return;

    el.classList.add('show');
    el.innerHTML = `
      <div class="mobile-ad-inner">
        <img src="${data.ads.mobileBottom.image || data.ads.mobileBottom.fallback}" alt="广告">
        <div class="mobile-ad-text">
          <h4>${data.ads.mobileBottom.text} <span class="ad-label">推广</span></h4>
          <p>点击查看详情</p>
        </div>
        <a href="${data.ads.mobileBottom.link}" class="mobile-ad-cta" target="_blank" rel="noopener">去看看</a>
        <button class="mobile-ad-close" onclick="this.closest('.mobile-bottom-ad').style.display='none'">×</button>
      </div>`;

    // 仅移动端显示
    const mq = window.matchMedia('(max-width: 768px)');
    function checkMQ(e) {
      if (e.matches && data.ads.mobileBottom.enabled) {
        el.style.display = 'block';
      } else {
        el.style.display = 'none';
      }
    }
    mq.addEventListener('change', checkMQ);
    checkMQ(mq);
  }

  // ========== 灯箱 ==========
  let lightboxImages = [];
  let lightboxIndex = 0;

  function openLightbox(images, index) {
    lightboxImages = images;
    lightboxIndex = index;
    updateLightbox();
    const lb = $('#lightbox');
    lb.classList.add('show');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    const lb = $('#lightbox');
    lb.classList.remove('show');
    document.body.style.overflow = '';
  }

  function updateLightbox() {
    const img = lightboxImages[lightboxIndex];
    const lbImg = $('#lightboxImg');
    lbImg.src = img.src;
    lbImg.onerror = function () {
      this.onerror = null;
      if (img.fallback) this.src = img.fallback;
    };
    $('#lightboxCaption').textContent = img.caption || '';
  }

  function initLightbox() {
    $('#lightboxClose').addEventListener('click', closeLightbox);
    $('#lightboxPrev').addEventListener('click', () => {
      lightboxIndex = (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length;
      updateLightbox();
    });
    $('#lightboxNext').addEventListener('click', () => {
      lightboxIndex = (lightboxIndex + 1) % lightboxImages.length;
      updateLightbox();
    });
    $('#lightbox').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (!$('#lightbox').classList.contains('show')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') {
        lightboxIndex = (lightboxIndex - 1 + lightboxImages.length) % lightboxImages.length;
        updateLightbox();
      }
      if (e.key === 'ArrowRight') {
        lightboxIndex = (lightboxIndex + 1) % lightboxImages.length;
        updateLightbox();
      }
    });
  }

  // ========== 滚动渐现 ==========
  function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    // 延迟一点等待 DOM 渲染
    setTimeout(() => {
      $$('.fade-in').forEach(el => observer.observe(el));
    }, 100);
  }

  // ========== 初始化 ==========
  async function init() {
    const data = await loadData();
    if (!data) {
      document.body.innerHTML = '<div style="text-align:center;padding:100px 20px;font-size:1.2rem;color:#636E72;">加载数据失败，请检查 site-data.json 文件</div>';
      return;
    }

    renderNav(data);
    renderHero(data);
    renderCampus(data);
    renderDormitory(data);
    renderCanteen(data);
    renderSurroundings(data);
    renderEnroll(data);
    renderFooter(data);
    renderMobileAd(data);
    initLightbox();
    initScrollAnimations();

    console.log('🎓 校园招生导览网站加载完成');
    console.log('💡 提示：打开 admin.html 可以管理网站内容');
  }

  // 等待 DOM 加载完成
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
