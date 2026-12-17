(() => {
  'use strict';
  const cfg = window.SITE;
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const text = (tag, value) => {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  };
  const money = n => new Intl.NumberFormat('ru-RU', {useGrouping:true}).format(n) + '\u00a0₽';
  const {contact, operator, form, prices} = cfg;
  const saving = Math.max(0, prices.site + prices.direct - prices.bundle);
  all('[data-brand]').forEach(x => x.textContent = cfg.brand);
  document.title = document.title.replace(/Форма$/, cfg.brand);
  all('[data-money]').forEach(x => {
    const key = x.dataset.money;
    x.textContent = money(key === 'saving' ? saving : prices[key]);
  });
  if (!saving) all('.save').forEach(el => el.hidden = true);

  const id = Number(cfg.metrikaId);
  let analytics = false;
  function goal(name) {
    if (analytics && typeof window.ym === 'function') window.ym(id, 'reachGoal', name);
  }
  function startAnalytics() {
    if (analytics) return;
    analytics = true;
    window.ym = window.ym || function(){ (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://mc.yandex.ru/metrika/tag.js';
    document.head.append(tag);
    window.ym(id, 'init', {clickmap:false,trackLinks:false,accurateTrackBounce:true,webvisor:false});
  }
  if (Number.isSafeInteger(id) && id > 0) {
    const key = 'forma-analytics-' + id;
    let choice;
    try { choice = localStorage.getItem(key); } catch {}
    const notice = document.createElement('aside');
    notice.id = 'analytics';
    notice.innerHTML = '<p>Разрешить Яндекс Метрике использовать cookie для анализа посещений? <a href="privacy.html#analytics-info">Подробнее</a></p><button class="btn small">Разрешить</button><button class="btn pale small">Отказаться</button>';
    notice.hidden = !!choice;
    document.body.append(notice);
    if (choice === 'yes') startAnalytics();
    notice.querySelectorAll('button').forEach((button,index) => {
      button.onclick = () => {
        notice.hidden = true;
        try { localStorage.setItem(key, index ? 'no' : 'yes'); } catch {}
        if (!index) startAnalytics();
        else if (analytics) {
          window.ym(id, 'destruct');
          analytics = false;
          location.reload();
        }
      };
    });
    const settings = text('button','Настройки аналитики');
    settings.onclick = () => { notice.hidden = false; notice.querySelector('button').focus(); };
    ($('.legal') || $('.policy')).append(settings);
  }
  const channels = [];
  if (contact.phone) channels.push([contact.phone,'tel:' + contact.phone.replace(/[^\d+]/g,'')]);
  if (contact.email) channels.push([contact.email,'mailto:' + contact.email]);
  if (contact.telegram) channels.push(['Telegram','https://t.me/' + encodeURIComponent(contact.telegram.replace(/^@/,''))]);
  all('[data-contacts]').forEach(container => {
    for (const [label,href] of channels) {
      const link = text('a',label);
      link.href = href;
      link.onclick = () => goal('contact_click');
      container.append(link);
    }
  });
  if ($('.policy')) {
    all('[data-operator]').forEach(x => x.textContent = operator[x.dataset.operator] || 'сведения пока не указаны');
    $('#draft').hidden = Object.values(operator).every(x=>x.trim());
    $('#processor').textContent = form.provider === 'yandex' ? 'Яндекс Формы' : 'Formspree';
    return;
  }
  const menu = $('#nav'), burger = $('.burger');
  function toggle(open) {
    menu.classList.toggle('open',open);
    burger.setAttribute('aria-expanded',String(open));
  }
  burger.onclick = () => toggle(!menu.classList.contains('open'));
  document.addEventListener('click', event => {
    if (!burger.contains(event.target)) toggle(false);
    if (event.target.closest('a[href="#request"]')) goal('contact_click');
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { toggle(false); burger.focus(); }
  });
  matchMedia('(max-width:960px)').addEventListener('change',()=>toggle(false));

  // Общая модель калькулятора, сводки в форме и содержимого письма.
  const extras = {
    catalog:'Каталог товаров или услуг', calculator:'Интерактивный калькулятор',
    graphics:'Индивидуальные изображения и графика', animation:'Расширенные анимации',
    section:'Дополнительный информационный раздел', copy:'Подготовка текстов для сайта',
    metrika:'Подключение Яндекс Метрики', domain:'Подключение домена'
  };
  const inputs = {};
  const base = all('input[name=base]');
  const service = $('#service');
  const services = Object.fromEntries([...service.options].map(opt=>[opt.value,opt.text]));
  const lead = $('#leadForm');
  const status = $('#status');
  const section = $('#options');
  let picked = new Set();
  let current, quote, total, used = false;
  for (const [key,label] of Object.entries(extras)) {
    const row = document.createElement('label');
    row.className = 'extra';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.value = key;
    inputs[key] = input;
    const caption = text('span',label);
    if (key === 'domain') caption.append(text('small','Без стоимости самого домена'));
    row.append(input,caption,text('strong','+' + money(prices[key])));
    section.append(row);
    input.onchange = () => {
      if (input.checked) picked.add(key); else picked.delete(key);
      calculate(current,true);
    };
  }
  function trackCalc() {
    if (!used) { goal('calculator_use'); used = analytics; }
  }
  function calculate(key, manual = false) {
    current = key;
    const ads = key === 'direct';
    const hasAnalytics = key !== 'site';
    if (manual) trackCalc();
    service.value = key;
    base.forEach(el => el.checked = el.value === key);
    section.hidden = ads;
    $('#onlyAds').hidden = !ads;
    $('#adBudget').hidden = !hasAnalytics;
    $('#discount').hidden = key !== 'bundle' || !saving;
    const lines = [[services[key],prices[key]]];
    for (const [name,input] of Object.entries(inputs)) {
      const included = name === 'metrika' && hasAnalytics;
      input.checked = included || (!ads && picked.has(name));
      input.disabled = ads || included;
      if (name === 'metrika') input.parentNode.lastChild.textContent = included ? 'Включено' : '+' + money(prices[name]);
      if (input.checked) lines.push([extras[name], included ? 0 : prices[name]]);
    }
    const rows = $('#rows');
    rows.replaceChildren();
    for (const [label,price] of lines) {
      const row = document.createElement('div');
      row.append(text('span',label),text('strong',price ? money(price) : 'Включено'));
      rows.append(row);
    }
    total = lines.reduce((s,item)=>s+item[1],0);
    $('#total').textContent = $('#estimate').textContent = money(total);
    $('#selected').textContent = lines.map(([name,value])=>name + (value ? '' : ' (включено)')).join(' · ');
    quote = lines.map(([name,value])=>name + ' — ' + (value ? money(value) : 'включено')).join('\n');
    if (key === 'bundle' && saving) quote += '\nЭкономия — ' + money(saving);
    quote += '\nПредварительная стоимость — ' + money(total);
    if (form.provider === 'yandex') setYandexLink();
  }
  let frame, refresh;
  function setYandexLink() {
    const link = $('#openForm');
    try {
      const url = new URL(form.yandexUrl);
      if (url.protocol !== 'https:' || !form.quoteField.trim()) throw Error();
      url.searchParams.set(form.quoteField, quote);
      link.href = url.href;
      url.searchParams.set('iframe', '1');
      if (!frame) {
        frame = document.createElement('iframe');
        frame.title = 'Заявка на создание сайта и продвижение';
        frame.loading = 'lazy';
        frame.style.cssText = 'display:block;width:100%;height:1050px;border:0;margin-top:16px;background:white;border-radius:16px';
        refresh = document.createElement('button');
        refresh.type = 'button';
        refresh.className = 'btn';
        refresh.textContent = 'Обновить расчёт в форме';
        refresh.hidden = true;
        const box = $('#yandex');
        box.style.minWidth = '0';
        box.querySelector('p').textContent = 'Проверьте расчёт и укажите удобный способ связи.';
        link.textContent = 'Открыть в отдельной вкладке';
        link.before(refresh, frame);
        frame.src = url.href;
      }
      const update = () => {
        frame.src = url.href;
        refresh.hidden = true;
        $('#yandex p').textContent = 'Проверьте расчёт и укажите удобный способ связи.';
      };
      if (frame.src === url.href || !frame.dataset.opened) {
        if (frame.src !== url.href) update();
        refresh.hidden = true;
        $('#yandex p').textContent = 'Проверьте расчёт и укажите удобный способ связи.';
      } else {
        refresh.hidden = false;
        $('#yandex p').textContent = 'Расчёт изменился. При обновлении формы введённые данные могут сброситься.';
        refresh.onclick = update;
      }
      if (!frame.dataset.watched) {
        frame.dataset.watched = '1';
        window.addEventListener('blur', () => {
          setTimeout(() => { if (document.activeElement === frame) frame.dataset.opened = '1'; }, 0);
        });
      }
      link.onclick = () => goal('contact_click');
    } catch {
      link.removeAttribute('href');
      link.hidden = true;
      $('#yandex p').textContent = 'Приём заявок пока не подключён.';
    }
  }
  base.forEach(el => el.onchange = () => calculate(el.value,true));
  service.onchange = () => calculate(service.value,true);
  all('[data-service]').forEach(el => el.onclick = () => calculate(el.dataset.service,true));
  $('#withQuote').onclick = trackCalc;
  if (form.provider === 'yandex') { lead.hidden = true; $('#yandex').hidden = false; }
  calculate(base.find(x=>x.checked)?.value || 'site');

  const dialog = $('dialog');
  let sample = '';
  all('.example').forEach(el => el.onclick = () => {
    sample = el.querySelector('strong').textContent;
    $('#sampleTitle').textContent = sample;
    $('#large').replaceChildren(el.querySelector('.mock').cloneNode(true));
    $('#sampleText').textContent = 'Демонстрационная концепция. ' + el.dataset.desc;
    dialog.showModal();
  });
  $('.close').onclick = () => dialog.close();
  dialog.onclick = event => {
    const r = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)) dialog.close();
  };
  $('#like').onclick = () => {
    dialog.close();
    if (current === 'direct') calculate('site');
    const message = lead.elements.message;
    const line = 'Мне нравится концепция «' + sample + '».';
    if (!message.value.includes(line) && message.value.length + line.length < 2000)
      message.value = [message.value,line].filter(Boolean).join('\n');
    if (form.provider === 'yandex') {
      calculate(current);
      quote += '\n' + line;
      setYandexLink();
    }
  };

  if (form.provider !== 'formspree') return;
  const f = lead.elements;
  const group = $('#inputs');
  let busy = false, delivered = false;
  const configured = /^https:\/\/[^\s]+$/i.test(form.endpoint.trim());
  group.disabled = false;
  function report(message, error = false) {
    status.textContent = message;
    status.classList.toggle('error',error);
  }
  if (!configured) report('Приём заявок пока не подключён. Данные не отправляются.');
  function invalid(input,message) {
    input.setAttribute('aria-invalid','true');
    input.setCustomValidity(message);
    input.reportValidity();
    report(message,true);
  }
  function clearErrors() {
    all('#inputs [aria-invalid]').forEach(input=>{input.removeAttribute('aria-invalid');input.setCustomValidity('');});
  }
  lead.addEventListener('input',()=>{ clearErrors(); if (status.classList.contains('error')) report(''); });
  lead.onsubmit = async event => {
    event.preventDefault();
    if (busy || delivered || f._gotcha.value) return;
    clearErrors();
    const name = f.name.value.trim(), phone = f.phone.value.trim(), email = f.email.value.trim();
    if (!/\p{L}/u.test(name)) return invalid(f.name,'Укажите имя.');
    if (!phone && !email) return invalid(f.phone,'Укажите телефон или электронную почту.');
    const digits = phone.replace(/\D/g,'');
    if (phone && (!/^\+?[\d\s()\-]+$/.test(phone) || !/^\d{10,15}$/.test(digits) || /^(\d)\1+$/.test(digits)))
      return invalid(f.phone,'Проверьте номер телефона. Введите от 10 до 15 цифр.');
    if (email && (!f.email.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(email) || email.includes('..')))
      return invalid(f.email,'Проверьте адрес электронной почты.');
    if (f.method.selectedIndex === 1 && !phone) return invalid(f.phone,'Для звонка укажите телефон.');
    if (f.method.selectedIndex === 2 && !email) return invalid(f.email,'Для ответа по почте укажите адрес.');
    if (!f.consent.checked) return invalid(f.consent,'Подтвердите согласие на обработку данных.');
    if (!configured) return report('Приём заявок пока не подключён. Заявка не отправлена.',true);
    const data = new FormData();
    const values = {
      name, phone, email, service: services[current], contact_method: f.method.value,
      message: f.message.value.trim(), estimate: quote, total_rub: total, consent:'Да',
      consent_at: new Date().toISOString(), _subject: cfg.brand + ' — ' + services[current]
    };
    for (const [key,value] of Object.entries(values)) if (value !== '') data.append(key,value);
    busy = true;
    group.disabled = true;
    report('Отправляем заявку…');
    const cancel = new AbortController();
    const timeout = setTimeout(()=>cancel.abort(),20000);
    try {
      const result = await fetch(form.endpoint.trim(), {
        method:'POST', body:data, headers:{Accept:'application/json'}, signal:cancel.signal,
        credentials:'omit', redirect:'error', referrerPolicy:'strict-origin-when-cross-origin'
      });
      if (!result.ok) throw Error();
      const confirmation = await result.json();
      if (confirmation?.ok !== true || confirmation.error || confirmation.errors?.length) throw Error();
      delivered = true;
      lead.reset();
      service.value = current;
      group.hidden = true;
      $('#again').hidden = false;
      report('Спасибо! Сервис принял вашу заявку. Свяжемся с вами для уточнения деталей.');
      goal('lead_sent');
    } catch {
      report('Не удалось подтвердить отправку. Проверьте соединение и попробуйте позже. Введённые данные сохранены в форме.',true);
    } finally {
      clearTimeout(timeout);
      busy = false;
      group.disabled = delivered;
    }
  };
  $('#again').onclick = () => {
    delivered = false;
    group.hidden = group.disabled = false;
    $('#again').hidden = true;
    report('');
    f.name.focus();
  };
})();
