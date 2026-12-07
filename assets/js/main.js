// 404 Studio — site behaviour: dark mode, mobile navigation, contact form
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

  // ---------- Form messages ----------
  var MESSAGES = {
    'form.sent': 'Your email app has been opened with your message filled in. Press send to finish. Thank you for your enquiries.',
    'form.invalid': 'Please fill in all required fields with a valid e-mail address.'
  };

  function t(key) {
    return MESSAGES[key] || key;
  }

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
