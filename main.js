(function () {
  'use strict';

  // ymId подключается на Этапе 3 (0 отключает вызовы Метрики до настройки счётчика)
  window.TC_CONFIG = window.TC_CONFIG || {
    ymId: 0,
    leadEndpoint: 'https://api.techno-core.pro/lead'
  };

  // ── UTM PERSISTENCE ────────────────────────────────────────────────────
  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  function saveCurrentUtm() {
    try {
      const params = new URLSearchParams(window.location.search);
      const found = {};
      UTM_KEYS.forEach((k) => {
        const val = params.get(k);
        if (val && !val.includes('{') && !val.includes('}')) {
          found[k] = val;
        }
      });
      if (Object.keys(found).length > 0) {
        sessionStorage.setItem('tc_utm', JSON.stringify(found));
      }
    } catch (_) {}
  }

  function getSavedUtm() {
    try {
      const raw = sessionStorage.getItem('tc_utm');
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  saveCurrentUtm();

  const root = document.documentElement;
  const themeBtn = document.getElementById('themeToggle');
  const burger = document.getElementById('burger');
  const mobileMenu = document.getElementById('mobileMenu');
  const progressBar = document.getElementById('scrollProgress');
  const toastEl = document.getElementById('toast');

  function trackGoal(name, params) {
    try {
      if (window.TC_CONFIG.ymId && typeof window.ym === 'function') {
        window.ym(window.TC_CONFIG.ymId, 'reachGoal', name, params || {});
      }
    } catch (_) {}
  }

  // ── THEME TOGGLE ───────────────────────────────────────────────────────
  function getEffectiveTheme() {
    const explicit = root.getAttribute('data-theme');
    if (explicit === 'dark' || explicit === 'light') return explicit;
    const isMobileDark =
      window.matchMedia('(max-width: 768px) and (prefers-color-scheme: dark)').matches;
    return isMobileDark ? 'dark' : 'light';
  }

  const savedTheme = localStorage.getItem('tc_theme');
  if (savedTheme === 'dark' || savedTheme === 'light') {
    root.setAttribute('data-theme', savedTheme);
  }

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      localStorage.setItem('tc_theme', next);
    });
  }

  // ── MOBILE MENU ────────────────────────────────────────────────────────
  function closeMenu() {
    if (!mobileMenu || !burger) return;
    mobileMenu.classList.remove('open');
    burger.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  }

  if (burger && mobileMenu) {
    burger.addEventListener('click', () => {
      const isOpen = mobileMenu.classList.toggle('open');
      burger.classList.toggle('open', isOpen);
      burger.setAttribute('aria-expanded', String(isOpen));
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });
  }

  // ── SCROLL PROGRESS & ACTIVE NAV LINK ──────────────────────────────────
  function updateProgress() {
    if (!progressBar) return;
    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    progressBar.style.transform = `scaleX(${ratio})`;
  }

  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress, { passive: true });
  updateProgress();

  const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
  const observedSections = navLinks
    .map((a) => {
      const href = a.getAttribute('href') || '';
      return href.startsWith('#') ? document.querySelector(href) : null;
    })
    .filter(Boolean);

  if (observedSections.length > 0 && 'IntersectionObserver' in window) {
    const navObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = '#' + entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('active', link.getAttribute('href') === id);
            });
          }
        });
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: 0 }
    );
    observedSections.forEach((sec) => navObs.observe(sec));
  }

  // ── REVEAL ANIMATION WITH STAGGER ──────────────────────────────────────
  const revealItems = Array.from(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    revealItems.forEach((el, idx) => {
      if (!el.style.getPropertyValue('--reveal-delay')) {
        el.style.setProperty('--reveal-delay', `${(idx % 4) * 55}ms`);
      }
      revealObs.observe(el);
    });
  } else {
    revealItems.forEach((el) => el.classList.add('visible'));
  }

  // ── CASES ACCORDION & TABS ─────────────────────────────────────────────
  document.querySelectorAll('.project-row').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.project-item');
      if (!item) return;
      const isOpen = item.classList.contains('open');

      document.querySelectorAll('.project-item.open').forEach((other) => {
        other.classList.remove('open');
        const otherBtn = other.querySelector('.project-row');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
      });

      if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  document.querySelectorAll('.exp-tab').forEach((tabBtn) => {
    tabBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const item = tabBtn.closest('.project-item');
      const targetKey = tabBtn.getAttribute('data-tab');
      if (!item || !targetKey) return;

      item.querySelectorAll('.exp-tab').forEach((t) => t.classList.remove('active'));
      tabBtn.classList.add('active');

      item.querySelectorAll('.exp-pane').forEach((pane) => {
        pane.classList.toggle('active', pane.getAttribute('data-pane') === targetKey);
      });
    });
  });

  // ── FAQ ACCORDION ──────────────────────────────────────────────────────
  document.querySelectorAll('.faq-q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      if (!item) return;
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach((other) => {
        other.classList.remove('open');
        const otherBtn = other.querySelector('.faq-q');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // ── CLIPBOARD COPY + TOAST ─────────────────────────────────────────────
  let toastTimer = null;
  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    }
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy');
      const label = btn.getAttribute('data-copy-msg') || 'Скопировано в буфер обмена';
      const goal = btn.getAttribute('data-goal');
      if (!value) return;
      await copyText(value);
      showToast(label);
      if (goal) trackGoal(goal);
    });
  });

  // ── ANALYTICS GOALS ────────────────────────────────────────────────────
  function bindAnalyticsLinks(scope) {
    const rootEl = scope || document;
    rootEl.querySelectorAll('a[href^="tel:"]').forEach((a) => {
      a.addEventListener('click', () => trackGoal('click_phone'));
    });
    rootEl.querySelectorAll('a[href^="mailto:"]').forEach((a) => {
      a.addEventListener('click', () => trackGoal('click_email'));
    });
    rootEl.querySelectorAll('a[href*="max.ru"]').forEach((a) => {
      a.addEventListener('click', () => trackGoal('click_max'));
    });
  }

  bindAnalyticsLinks(document);

  // ── INTERACTIVE QUALIFIER (TWO-LAYER: EXECUTIVE + IT) ───────────────────
  const TASK_PROFILES = {
    rag: {
      label: 'Умный поиск по документам и базе компании',
      platformValue: 'Поиск по документам (RAG)',
      stage: 'Пилот 1A · Умный поиск по базе компании',
      days: '7–10 рабочих дней',
      budget: 'от 90 000 ₽',
      benefit: 'Сотрудники перестают искать ответы вручную и отвлекать опытных специалистов: точный ответ со ссылкой на документ выдаётся за 10 секунд.',
      itSummary: 'Стек для IT: локальный RAG (Qdrant + Ollama + SQLite-кэш), OCR для сканов, AST-нарезка кода, ST-парсер ПЛК, фоновый индексатор kb-watch и MCP-доступ.'
    },
    docforge: {
      label: 'Авторазбор счетов, ТЗ, смет и техдокументации',
      platformValue: 'Разбор счетов, ТЗ и документации',
      stage: 'Пилот 1B · Автоматизация счетов и документов',
      days: '10–14 рабочих дней',
      budget: 'от 120 000 ₽',
      benefit: 'Убираем ручной перенос из многостраничных PDF-счетов в Excel, автоматически ловим дубликаты и расхождения, собираем проверенные спецификации и паспорта.',
      itSummary: 'Стек для IT: конвейер DocForge (11 MCP-инструментов), SHA-256 дедуп, математическая сверка счетов, LibreOffice headless, XML-аудит OOXML/XLSX, 12/12 тестов.'
    },
    analytics: {
      label: 'Ежедневный ИИ-контроль рекламы и продаж в MAX',
      platformValue: 'ИИ-контроль рекламы в MAX',
      stage: 'Пилот 1C · ИИ-аналитик рекламы и продаж',
      days: '5–7 рабочих дней',
      budget: 'от 80 000 ₽',
      benefit: 'Руководитель каждое утро получает в мессенджер MAX понятную сводку по Директу, Метрике и Авито: где уходит бюджет, какие ставки снизить и где упала конверсия.',
      itSummary: 'Стек для IT: сервис по systemd.timer (0 МБ RAM в простое), API Директ v5 + Метрика + Avito Pro, SQLite WAL, обход лимитов 429 и TLS Минцифры для MAX.'
    },
    mcp: {
      label: 'Подключение ИИ к 1С, Битрикс24, amoCRM или БД',
      platformValue: 'Подключение ИИ к 1С / CRM (MCP)',
      stage: 'Ступень 2 · Интеграция ИИ с учётными системами',
      days: '3–6 недель',
      budget: 'от 250 000 ₽',
      benefit: 'ИИ работает с реальными заказами, остатками и карточками клиентов без ручного копирования, но строго в рамках выданных ему прав.',
      itSummary: 'Стек для IT: кастомный MCP-сервер (Model Context Protocol) с типизированными инструментами, разграничением прав, валидацией схем и журналом вызовов.'
    },
    hybrid: {
      label: 'Свой закрытый ИИ-сервер без переплаты за облако',
      platformValue: 'Свой закрытый ИИ-сервер (VPS + GPU)',
      stage: 'Ступень 2 · Свой закрытый контур под ключ',
      days: '7–14 рабочих дней',
      budget: 'от 150 000 ₽',
      benefit: 'Компания не платит десятки тысяч рублей в месяц за аренду облачных видеокарт: агенты работают круглосуточно, а тяжёлые модели запускаются на вашем офисном сервере с GPU.',
      itSummary: 'Стек для IT: лёгкий Linux VPS (24/7) + приватная mesh-сеть Tailscale/Headscale + офисный GPU-узел (SSH ed25519 без открытых портов) + общий NAS и tmux.'
    },
    repo: {
      label: 'Независимая проверка кода подрядчиков без утечек',
      platformValue: 'Проверка кода (Repo-Analysis)',
      stage: 'Пилот 1D · Приватный аудит кодовой базы',
      days: '5–7 рабочих дней',
      budget: 'от 70 000 ₽',
      benefit: 'Понятная карта архитектуры и список рисков перед приёмкой проекта или при разборе старой программы — исходный код не покидает контур компании.',
      itSummary: 'Стек для IT: Repo-Analysis — AST-экстрактор, map-reduce на локальной Ollama с лимитами времени/чанков, 8 тегов рисков, flock и SHA-256 manifest.json.'
    },
    industrial: {
      label: 'ИИ-решения для производства, ПТО и АСУ ТП',
      platformValue: 'ИИ для производства и АСУ ТП',
      stage: 'Ступень 2 · Отраслевой контур для заводов и ПТО',
      days: '2–6 недель',
      budget: 'от 180 000 ₽',
      benefit: 'Автоматизируем рутину инженеров и ПТО: сверку схем со счетами, поиск типовых узлов в архивах и выпуск паспортов и инструкций по стандарту предприятия.',
      itSummary: 'Стек для IT: связка Librarian (парсер ST IEC 61131-3 + SimaticML) и DocForge (ГОСТ 2.710, XT*, ПЛК), режим read-only для OPC UA / SCADA без записи в ПЛК.'
    }
  };

  function initQualifier() {
    const rootEl = document.getElementById('aiQualifier');
    if (!rootEl) return;

    const taskGroup = rootEl.querySelector('[data-q-group="task"]');
    const contourGroup = rootEl.querySelector('[data-q-group="contour"]');
    const intGroup = rootEl.querySelector('[data-q-group="integrations"]');
    const formatGroup = rootEl.querySelector('[data-q-group="format"]');

    const outStage = document.getElementById('qualStage');
    const outDays = document.getElementById('qualDays');
    const outBudget = document.getElementById('qualBudget');
    const outBenefit = document.getElementById('qualBenefit');
    const outIt = document.getElementById('qualIt');
    const applyBtn = document.getElementById('qualApplyBtn');

    function getActiveSingle(group, fallback) {
      if (!group) return fallback;
      const active = group.querySelector('.qual-chip.active');
      return active ? active.getAttribute('data-val') : fallback;
    }

    function getActiveMulti(group) {
      if (!group) return [];
      return Array.from(group.querySelectorAll('.qual-chip.active')).map((el) =>
        el.textContent.trim()
      );
    }

    function getActiveLabel(group, fallback) {
      if (!group) return fallback;
      const active = group.querySelector('.qual-chip.active');
      return active ? active.textContent.trim() : fallback;
    }

    function computeState() {
      const taskKey = getActiveSingle(taskGroup, 'rag');
      const contourKey = getActiveSingle(contourGroup, 'onprem');
      const formatKey = getActiveSingle(formatGroup, 'pilot');
      const integrations = getActiveMulti(intGroup);
      const base = TASK_PROFILES[taskKey] || TASK_PROFILES.rag;

      let stage = base.stage;
      let days = base.days;
      let budget = base.budget;

      if (formatKey === 'audit') {
        stage = 'Ступень 0 · Разбор задач и смета (' + base.label + ')';
        days = '3–5 рабочих дней';
        budget = '25 000 ₽ (засчитывается в пилот)';
      } else if (formatKey === 'custom') {
        stage = 'Ступень 2 · Полное внедрение под ключ';
        days = '3–8 недель';
        budget = taskKey === 'mcp' || taskKey === 'industrial' ? '250 000 – 800 000+ ₽' : 'от 220 000 ₽';
      } else if (formatKey === 'retainer') {
        stage = 'Пилот + сопровождение по SLA (Ступень 3)';
        days = base.days + ' + поддержка';
        budget = base.budget + ' + от 35 000 ₽/мес';
      }

      let contourText = '';
      if (contourKey === 'onprem') {
        contourText = ' Всё работает строго на сервере компании без выхода файлов в интернет.';
      } else if (contourKey === 'hybrid') {
        contourText = ' Используется гибридная схема с вашим офисным ПК/сервером с видеокартой без переплаты за облако.';
      } else {
        contourText = ' Развёртывание в изолированном российском контуре в соответствии с 152-ФЗ.';
      }

      let intText = '';
      if (integrations.length > 0 && !integrations.includes('Без внешних интеграций')) {
        intText = ' Подключаемые системы: ' + integrations.join(', ') + '.';
      }

      return {
        taskKey,
        platformValue: base.platformValue,
        taskLabel: base.label,
        contourLabel: getActiveLabel(contourGroup, 'На сервере компании'),
        formatLabel: getActiveLabel(formatGroup, 'Запуск пилота'),
        integrations,
        stage,
        days,
        budget,
        benefit: base.benefit + contourText + intText,
        itSummary: base.itSummary
      };
    }

    function render() {
      const st = computeState();
      if (outStage) outStage.textContent = st.stage;
      if (outDays) outDays.textContent = st.days;
      if (outBudget) outBudget.textContent = st.budget;
      if (outBenefit) outBenefit.textContent = st.benefit;
      if (outIt) outIt.textContent = st.itSummary;
    }

    [taskGroup, contourGroup, formatGroup].forEach((group) => {
      if (!group) return;
      group.addEventListener('click', (e) => {
        const btn = e.target.closest('.qual-chip');
        if (!btn) return;
        group.querySelectorAll('.qual-chip').forEach((c) => {
          c.classList.remove('active');
          c.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        render();
      });
    });

    if (intGroup) {
      intGroup.addEventListener('click', (e) => {
        const btn = e.target.closest('.qual-chip');
        if (!btn) return;
        const val = btn.getAttribute('data-val');
        if (val === 'none') {
          intGroup.querySelectorAll('.qual-chip').forEach((c) => {
            c.classList.remove('active');
            c.setAttribute('aria-pressed', 'false');
          });
          btn.classList.add('active');
          btn.setAttribute('aria-pressed', 'true');
        } else {
          const noneBtn = intGroup.querySelector('.qual-chip[data-val="none"]');
          if (noneBtn) {
            noneBtn.classList.remove('active');
            noneBtn.setAttribute('aria-pressed', 'false');
          }
          const next = !btn.classList.contains('active');
          btn.classList.toggle('active', next);
          btn.setAttribute('aria-pressed', String(next));
        }
        render();
      });
    }

    document.querySelectorAll('[data-select-task]').forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        const taskKey = trigger.getAttribute('data-select-task');
        const fmtKey = trigger.getAttribute('data-select-format');
        if (taskKey && taskGroup) {
          const targetChip = taskGroup.querySelector(`.qual-chip[data-val="${taskKey}"]`);
          if (targetChip) {
            taskGroup.querySelectorAll('.qual-chip').forEach((c) => {
              c.classList.remove('active');
              c.setAttribute('aria-pressed', 'false');
            });
            targetChip.classList.add('active');
            targetChip.setAttribute('aria-pressed', 'true');
          }
        }
        if (fmtKey && formatGroup) {
          const fmtChip = formatGroup.querySelector(`.qual-chip[data-val="${fmtKey}"]`);
          if (fmtChip) {
            formatGroup.querySelectorAll('.qual-chip').forEach((c) => {
              c.classList.remove('active');
              c.setAttribute('aria-pressed', 'false');
            });
            fmtChip.classList.add('active');
            fmtChip.setAttribute('aria-pressed', 'true');
          }
        }
        render();
        const qualSec = document.getElementById('qualifier');
        if (qualSec) {
          e.preventDefault();
          qualSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        const st = computeState();
        const form = document.querySelector('#contact .lead-form');
        if (form) {
          const sel = form.querySelector('select[name="platform"]');
          const msg = form.querySelector('textarea[name="message"]');
          if (sel) sel.value = st.platformValue;
          if (msg) {
            const intText = st.integrations.length ? st.integrations.join(', ') : 'Без внешних интеграций';
            msg.value = [
              `Запрос с подборщика ai.techno-core.pro:`,
              `• Задача: ${st.taskLabel}`,
              `• Где хранятся данные: ${st.contourLabel}`,
              `• Системы для подключения: ${intText}`,
              `• Формат старта: ${st.formatLabel}`,
              `• Ориентир: ${st.stage} (${st.days}, ${st.budget})`
            ].join('\n');
          }
          const contactSec = document.getElementById('contact');
          if (contactSec) {
            contactSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
          const contactInput = form.querySelector('input[name="contact"]');
          if (contactInput) setTimeout(() => contactInput.focus(), 450);
          showToast('Бриф перенесён в форму заявки');
          trackGoal('qualifier_apply');
        }
      });
    }

    render();
  }

  initQualifier();

  // ── LEAD FORM ──────────────────────────────────────────────────────────
  function ensureHoneypot(form) {
    if (form.querySelector('[name="website"]')) return;
    const hp = document.createElement('input');
    hp.type = 'text';
    hp.name = 'website';
    hp.className = 'tc-hp';
    hp.tabIndex = -1;
    hp.autocomplete = 'off';
    hp.setAttribute('aria-hidden', 'true');
    form.appendChild(hp);
  }

  function bindLeadForm(form) {
    if (!form || form.dataset.tcBound === '1') return;
    form.dataset.tcBound = '1';
    ensureHoneypot(form);

    const statusBox = form.querySelector('.form-status');
    const submitBtn = form.querySelector('button[type="submit"]');

    function setStatus(html, isError) {
      if (!statusBox) return;
      statusBox.innerHTML = html;
      statusBox.classList.toggle('error', Boolean(isError));
      statusBox.classList.add('visible');
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameVal = (form.querySelector('[name="name"]')?.value || '').trim();
      const contactVal = (form.querySelector('[name="contact"]')?.value || '').trim();
      const platformVal = (form.querySelector('[name="platform"]')?.value || '').trim();
      const messageVal = (form.querySelector('[name="message"]')?.value || '').trim();
      const consent = form.querySelector('[name="consent"]');

      if (!contactVal || !messageVal) {
        setStatus('Укажите телефон или email и кратко опишите задачу.', true);
        return;
      }
      if (consent && !consent.checked) {
        setStatus('Подтвердите согласие на обработку персональных данных.', true);
        return;
      }

      const summary = [
        `Заявка с сайта ai.techno-core.pro (${form.getAttribute('data-page') || 'Главная'})`,
        `Имя / компания: ${nameVal || 'не указано'}`,
        `Контакт: ${contactVal}`,
        `Направление: ${platformVal || 'не выбрано'}`,
        `Задача: ${messageVal}`
      ].join('\n');

      if (window.TC_CONFIG.leadEndpoint) {
        if (submitBtn) submitBtn.disabled = true;
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timerId = controller ? setTimeout(() => controller.abort(), 12000) : null;
        try {
          const websiteVal = (form.querySelector('[name="website"]')?.value || '').trim();
          const resp = await fetch(window.TC_CONFIG.leadEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller ? controller.signal : undefined,
            body: JSON.stringify({
              name: nameVal,
              contact: contactVal,
              platform: platformVal,
              message: messageVal,
              page: window.location.href,
              pageTitle: form.getAttribute('data-page') || document.title,
              utm: getSavedUtm(),
              website: websiteVal
            })
          });
          if (!resp.ok) throw new Error('HTTP ' + resp.status);
          trackGoal('form_submit');
          form.reset();
          setStatus('Заявка отправлена. Ответим в рабочее время по указанному контакту.', false);
          return;
        } catch (_) {
          // Fallback to mailto + copy below
        } finally {
          if (timerId) clearTimeout(timerId);
          if (submitBtn) submitBtn.disabled = false;
        }
      }

      await copyText(summary);
      trackGoal('form_submit');

      const subject = encodeURIComponent(`Заявка ТЕХНО.Core AI — ${platformVal || 'Внедрение ИИ'}`);
      const body = encodeURIComponent(summary);
      const mailHref = `mailto:tretyakov@m8082848.ru?subject=${subject}&body=${body}`;

      setStatus(
        `Текст заявки скопирован в буфер обмена. ` +
          `<a href="${mailHref}" style="color:var(--accent);text-decoration:underline;">Открыть в почте</a> ` +
          `или <a href="https://max.ru/id660405199942_biz" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">отправить в MAX</a>.`,
        false
      );

      const anchor = document.createElement('a');
      anchor.href = mailHref;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    });
  }

  document.querySelectorAll('.lead-form').forEach(bindLeadForm);

  // ── FLOATING LEAD WIDGET (EMAIL + MAX) ─────────────────────────────────
  function mountLeadWidget() {
    if (!document.body || document.getElementById('tcChatFab')) return;

    const fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'tcChatFab';
    fab.className = 'tc-chat-fab';
    fab.setAttribute('aria-expanded', 'false');
    fab.setAttribute('aria-controls', 'tcChatPanel');
    fab.innerHTML =
      '<span class="tc-chat-fab-dot" aria-hidden="true"></span>' +
      '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>' +
      '</svg>' +
      '<span>Обсудить задачу</span>';

    const panel = document.createElement('aside');
    panel.id = 'tcChatPanel';
    panel.className = 'tc-chat-panel';
    panel.setAttribute('aria-hidden', 'true');
    panel.setAttribute('aria-label', 'Форма обратной связи');

    const pageLabel = `Виджет — ${document.title || 'ТЕХНО.Core AI'}`;
    panel.innerHTML =
      '<div class="tc-chat-head">' +
        '<div>' +
          '<div class="tc-chat-title">Обсудить автоматизацию с ИИ</div>' +
          '<div class="tc-chat-sub">Заявка сразу придёт на почту и в MAX</div>' +
        '</div>' +
        '<button type="button" class="tc-chat-close" aria-label="Закрыть форму">&times;</button>' +
      '</div>' +
      '<div class="tc-chat-body">' +
        `<form class="lead-form" data-page="${pageLabel.replace(/"/g, '&quot;')}" novalidate>` +
          '<div class="form-grid">' +
            '<div class="form-field">' +
              '<label for="tcWidgetName">Имя / компания</label>' +
              '<input id="tcWidgetName" name="name" type="text" placeholder="Например, Алексей, директор">' +
            '</div>' +
            '<div class="form-field">' +
              '<label for="tcWidgetContact">Телефон или Email</label>' +
              '<input id="tcWidgetContact" name="contact" type="text" required placeholder="+7 ... или почта">' +
            '</div>' +
            '<div class="form-field">' +
              '<label for="tcWidgetPlatform">Какая задача интересует</label>' +
              '<select id="tcWidgetPlatform" name="platform">' +
                '<option value="Разбор задач и смета (AI-аудит)">Разбор задач и смета (3–5 дней)</option>' +
                '<option value="Поиск по документам (RAG)">Поиск по документам и базе знаний</option>' +
                '<option value="Разбор счетов, ТЗ и документации">Разбор счетов, ТЗ и смет</option>' +
                '<option value="ИИ-контроль рекламы в MAX">ИИ-контроль рекламы и продаж в MAX</option>' +
                '<option value="Подключение ИИ к 1С / CRM (MCP)">Подключение ИИ к 1С, Битрикс24, CRM</option>' +
                '<option value="Свой закрытый ИИ-сервер (VPS + GPU)">Свой закрытый ИИ-сервер (VPS + GPU)</option>' +
                '<option value="Проверка кода (Repo-Analysis)">Проверка кода подрядчиков без утечек</option>' +
                '<option value="ИИ для производства и АСУ ТП">ИИ для производства, ПТО и АСУ ТП</option>' +
              '</select>' +
            '</div>' +
            '<div class="form-field">' +
              '<label for="tcWidgetMessage">Краткое описание задачи</label>' +
              '<textarea id="tcWidgetMessage" name="message" required placeholder="Опишите простыми словами, что нужно ускорить или автоматизировать"></textarea>' +
            '</div>' +
          '</div>' +
          '<label class="form-checkbox">' +
            '<input type="checkbox" name="consent" checked>' +
            '<span>Согласен с <a href="/privacy/">политикой обработки персональных данных</a></span>' +
          '</label>' +
          '<div class="form-actions">' +
            '<button type="submit" class="btn-primary">Отправить заявку</button>' +
          '</div>' +
          '<div class="form-status" aria-live="polite"></div>' +
        '</form>' +
      '</div>' +
      '<div class="tc-chat-foot">' +
        '<span>Прямая связь:</span>' +
        '<a href="https://max.ru/id660405199942_biz" target="_blank" rel="noopener">MAX</a>' +
        '<a href="mailto:tretyakov@m8082848.ru">tretyakov@m8082848.ru</a>' +
        '<a href="tel:+79222094545">+7 (922) 209-45-45</a>' +
      '</div>';

    document.body.appendChild(fab);
    document.body.appendChild(panel);

    const closeBtn = panel.querySelector('.tc-chat-close');
    const widgetForm = panel.querySelector('.lead-form');
    bindAnalyticsLinks(panel);
    bindLeadForm(widgetForm);

    function setOpen(next) {
      panel.classList.toggle('open', next);
      panel.setAttribute('aria-hidden', String(!next));
      fab.setAttribute('aria-expanded', String(next));
      if (next) {
        const contactInput = panel.querySelector('[name="contact"]');
        if (contactInput) setTimeout(() => contactInput.focus(), 60);
      }
    }

    fab.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(!panel.classList.contains('open'));
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => setOpen(false));
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && panel.classList.contains('open')) {
        setOpen(false);
      }
    });

    document.addEventListener('click', (e) => {
      if (!panel.classList.contains('open')) return;
      if (!panel.contains(e.target) && !fab.contains(e.target)) {
        setOpen(false);
      }
    });
  }

  mountLeadWidget();

  // ── COOKIE NOTICE ──────────────────────────────────────────────────────
  const cookieBar = document.getElementById('cookieBar');
  const cookieBtn = document.getElementById('cookieAccept');
  if (cookieBar && !localStorage.getItem('tc_cookies_ok')) {
    cookieBar.classList.add('visible');
    if (cookieBtn) {
      cookieBtn.addEventListener('click', () => {
        localStorage.setItem('tc_cookies_ok', '1');
        cookieBar.classList.remove('visible');
      });
    }
  }
})();
