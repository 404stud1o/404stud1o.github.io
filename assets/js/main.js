// 404 Studio — site behaviour: dark mode, language selector, mobile navigation, contact form
(function () {
  'use strict';

  var root = document.documentElement;

  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (e) {
      return null;
    }
    return null;
  }

  // ---------- Dark mode ----------
  var themeBtn = document.querySelector('.theme-toggle');

  function paintThemeIcon() {
    if (!themeBtn) return;
    var dark = root.classList.contains('dark');
    themeBtn.innerHTML = dark ? '<i class="fa-solid fa-sun" aria-hidden="true"></i>' : '<i class="fa-solid fa-moon" aria-hidden="true"></i>';
    themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var dark = !root.classList.contains('dark');
      root.classList.toggle('dark', dark);
      store('theme', dark ? 'dark' : 'light');
      paintThemeIcon();
    });
  }
  paintThemeIcon();

  // ---------- Language (en-GB / zh-HK) ----------
  var ZH = {
    'Music': '音樂',
    'Demos': 'Demo 作品',
    'Participated Works': '參與作品',
    'Covers & Remixes': '翻唱及重新混音',
    'Engineering': '工程',
    'Personal Projects': '個人項目',
    'Academic Projects': '學術項目',
    'Contact': '聯絡',
    'About': '關於',
    'Qualifications': '資歷',
    'Music Demos': '音樂 Demo',
    'Hertz-HZT Demos': 'Hertz-HZT Demo 作品',
    'Instagram Feed': 'Instagram 動態',
    'Year of 2022': '2022 年',
    'Year of 2023': '2023 年',
    'Year of 2024': '2024 年',
    'Year of 2025': '2025 年',
    'Year of 2026': '2026 年',
    'Year of 2027': '2027 年',
    'Report or Suggest an Issue': '回報或建議問題',
    'Skip to content': '跳至內容',
    '© 2026, 404 Studio. All Rights Reserved.': '© 2026, 404 Studio。版權所有。',
    'listen now': '立即收聽',
    'accompaniment': '伴奏',
    'view details': '查看詳情',
    'view contents': '查看內容',
    'Access the tool': '使用工具',
    'Website': '網站',
    'animated demo video': '動畫示範影片',
    'animated lyrics video': '動態歌詞影片',
    'scores & instrumental recordings': '樂譜及樂器錄音',
    'instrumental': '純音樂',
    'original demo': '原始 Demo',
    'project highlights': '精選項目',
    'latest music compositions & arrangements': '最新音樂創作及編曲',
    'latest participated works': '最新參與作品',
    'instagram feed': 'Instagram 動態',
    'view full instagram feed': '查看完整 Instagram 動態',
    'view full feed & profile': '查看完整動態及個人檔案',
    'latest posts': '最新帖子',
    'highlights': '精選',
    'demos': 'Demo 作品',
    'participated works': '參與作品',
    'covers & remixes': '翻唱及重新混音',
    'personal projects': '個人項目',
    'academic projects': '學術項目',
    'demos by year': '按年份瀏覽 Demo',
    'qualifications': '資歷',
    'awards': '獎項',
    'background': '背景',
    'current education': '現時學歷',
    'work experiences': '工作經驗',
    'logo design': '標誌設計',
    'streaming platforms': '串流平台',
    'full version on:': '完整版本：',
    'officials': '官方資料',
    'Page Not Found': '找不到頁面',
    'Sorry, the page you are looking for does not exist.': '抱歉，你要找的頁面並不存在。',
    'Back to home': '返回主頁',
    'submit': '提交',
    'full name': '全名',
    'job title & organisation': '職銜及機構',
    'e-mail': '電郵',
    'message': '訊息',
    'form.sent': '已開啟你的電郵程式並填妥訊息，請按「傳送」完成。多謝你的查詢。',
    'form.invalid': '請填寫所有必填欄位，並輸入有效的電郵地址。'
  };
  var EN = {
    'form.sent': 'Your email app has been opened with your message filled in. Press send to finish. Thank you for your enquiries.',
    'form.invalid': 'Please fill in all required fields with a valid e-mail address.'
  };

  var lang = store('lang') === 'zh-HK' ? 'zh-HK' : 'en-GB';

  function norm(s) {
    return (s || '').replace(/\s+/g, ' ').trim();
  }

  function t(key) {
    if (lang === 'zh-HK' && ZH[key]) return ZH[key];
    return EN[key] || key;
  }

  function applyLang() {
    root.setAttribute('lang', lang);
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      if (!el.hasAttribute('data-en')) el.setAttribute('data-en', el.innerHTML);
      var original = el.getAttribute('data-en');
      var tmp = document.createElement('div');
      tmp.innerHTML = original;
      var key = norm(tmp.textContent);
      if (lang === 'zh-HK' && ZH[key]) {
        el.textContent = ZH[key];
      } else if (el.innerHTML !== original) {
        el.innerHTML = original;
      }
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
      if (!el.hasAttribute('data-en-ph')) el.setAttribute('data-en-ph', el.getAttribute('placeholder') || '');
      var en = el.getAttribute('data-en-ph');
      el.setAttribute('placeholder', lang === 'zh-HK' && ZH[norm(en)] ? ZH[norm(en)] : en);
    });
    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false');
    });
  }

  document.querySelectorAll('.lang-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      lang = b.getAttribute('data-lang');
      store('lang', lang);
      applyLang();
    });
  });
  applyLang();

  // ---------- Navigation ----------
  var burger = document.querySelector('.nav-burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = !document.body.classList.contains('nav-open');
      document.body.classList.toggle('nav-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.innerHTML = open ? '<i class="fa-solid fa-xmark" aria-hidden="true"></i>' : '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
    });
  }

  document.querySelectorAll('.sub-toggle').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var li = btn.closest('.has-sub');
      var open = !li.classList.contains('open');
      li.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      document.querySelectorAll('.has-sub.open').forEach(function (li) { li.classList.remove('open'); });
      if (document.body.classList.contains('nav-open') && burger) burger.click();
    }
  });

  // ---------- Contact form: format the enquiry and hand it to the visitor's email app ----------
  document.querySelectorAll('form.contact-form').forEach(function (form) {
    var status = form.querySelector('.form-status');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      var lines = [];
      var name = '';
      var email = '';
      form.querySelectorAll('.field').forEach(function (field) {
        var ctl = field.querySelector('input, textarea');
        var value = (ctl.value || '').trim();
        var valid = !ctl.required || value !== '';
        if (valid && ctl.type === 'email' && value !== '') valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        field.classList.toggle('invalid', !valid);
        if (!valid) ok = false;
        var label = field.getAttribute('data-label') || ctl.name;
        if (ctl.tagName === 'TEXTAREA') {
          lines.push('', label.charAt(0).toUpperCase() + label.slice(1) + ':', value || '-');
        } else {
          lines.push(label.charAt(0).toUpperCase() + label.slice(1) + ': ' + (value || '-'));
        }
        if (ctl.type === 'email') email = value;
        if (!name && ctl.type !== 'email' && ctl.tagName !== 'TEXTAREA') name = value;
      });
      if (!ok) {
        status.hidden = false;
        status.textContent = t('form.invalid');
        var first = form.querySelector('.field.invalid input, .field.invalid textarea');
        if (first) first.focus();
        return;
      }
      lines.push('', '---', 'Sent from the contact form on 404stud1o.github.io');
      var subject = 'Website Enquiry from ' + (name || email);
      var href = 'mailto:' + form.getAttribute('data-mailto') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\r\n'));
      window.location.href = href;
      status.hidden = false;
      status.textContent = t('form.sent');
    });
    form.querySelectorAll('input, textarea').forEach(function (ctl) {
      ctl.addEventListener('input', function () { ctl.closest('.field').classList.remove('invalid'); });
    });
  });
})();
