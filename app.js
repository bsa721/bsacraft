(() => {
  'use strict';

  const data = window.BSA_DATA;
  const toast = document.querySelector('#toast');
  const navigation = document.querySelector('#navigation');
  const menuToggle = document.querySelector('.menu-toggle');
  let toastTimer;

  function notify(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.hidden = false;
    toastTimer = setTimeout(() => { toast.hidden = true; }, 3000);
  }

  function closeNavigation() {
    navigation.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Открыть меню');
  }

  menuToggle.addEventListener('click', () => {
    const open = navigation.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  });
  navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeNavigation));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeNavigation(); });
  document.addEventListener('click', event => {
    if (!event.target.closest('.header')) closeNavigation();
  });

  async function copy(value, button) {
    try {
      await navigator.clipboard.writeText(value);
      notify(value.startsWith('/') ? `Команда ${value} скопирована` : 'Адрес сервера скопирован');
      if (button.closest('dialog')) {
        const old = button.textContent;
        button.textContent = 'Скопировано';
        setTimeout(() => { button.textContent = old; }, 1800);
      }
    } catch {
      const dialog = document.querySelector('#copy-dialog');
      const field = document.querySelector('#copy-value');
      field.value = value;
      if (!dialog.open) dialog.showModal();
      field.focus();
      field.select();
    }
  }

  document.querySelectorAll('[data-copy]').forEach(button => {
    button.addEventListener('click', () => copy(button.dataset.copy, button));
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  });
  document.querySelector('.copy-dismiss').addEventListener('click', () => document.querySelector('#copy-dialog').close());

  const schoolTabs = [...document.querySelectorAll('[data-school]')];
  function selectSchool(id, focus = false) {
    const school = data.schools[id];
    if (!school) return;
    schoolTabs.forEach(tab => {
      const selected = tab.dataset.school === id;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && focus) tab.focus();
    });
    document.querySelector('.magic-browser').style.setProperty('--school', school.color);
    document.querySelector('#school-symbol').textContent = school.symbol;
    document.querySelector('#school-name').textContent = school.name;
    document.querySelector('#school-role').textContent = school.role.toLocaleUpperCase('ru');
    document.querySelector('#spell-panel').setAttribute('aria-labelledby', `tab-${id}`);
    const list = document.querySelector('#spell-list');
    list.replaceChildren();
    school.spells.forEach(spell => {
      const article = document.createElement('article');
      article.className = 'spell';
      const heading = document.createElement('h4');
      heading.textContent = spell.name;
      const description = document.createElement('p');
      description.textContent = spell.description;
      article.append(heading, description);
      list.append(article);
    });
  }
  schoolTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectSchool(tab.dataset.school));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % schoolTabs.length;
      if (event.key === 'ArrowLeft') next = (index - 1 + schoolTabs.length) % schoolTabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = schoolTabs.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      selectSchool(schoolTabs[next].dataset.school, true);
    });
  });

  let filter = 'all';
  let expanded = false;
  const search = document.querySelector('#amulet-search');
  const grid = document.querySelector('#amulet-grid');
  const expandButton = document.querySelector('#show-all');
  const dialog = document.querySelector('#amulet-dialog');
  const priceFormat = new Intl.NumberFormat('ru-RU');
  const realmName = realm => realm === 'heaven' ? 'Небеса' : 'Бездна';

  function showAmulet(amulet) {
    dialog.dataset.realm = amulet.realm;
    document.querySelector('#dialog-mark').textContent = amulet.symbol;
    document.querySelector('#dialog-realm').textContent = realmName(amulet.realm);
    document.querySelector('#amulet-dialog-title').textContent = amulet.name;
    document.querySelector('#dialog-price').textContent = `${priceFormat.format(amulet.price)} Душ`;
    const list = document.querySelector('#dialog-bonuses');
    list.replaceChildren();
    amulet.bonuses.forEach(text => {
      const item = document.createElement('li');
      item.textContent = text;
      list.append(item);
    });
    dialog.showModal();
  }

  function amuletCount(number) {
    const last = number % 10;
    if (number % 100 >= 11 && number % 100 <= 14) return `${number} амулетов`;
    if (last === 1) return `${number} амулет`;
    if (last >= 2 && last <= 4) return `${number} амулета`;
    return `${number} амулетов`;
  }

  function renderCatalog() {
    const query = search.value.trim().toLocaleLowerCase('ru');
    const matches = data.amulets.filter(amulet => (filter === 'all' || amulet.realm === filter)
      && `${amulet.name} ${amulet.bonuses.join(' ')}`.toLocaleLowerCase('ru').includes(query));
    const visible = expanded ? matches : matches.slice(0, 8);
    grid.replaceChildren();
    visible.forEach(amulet => {
      const card = document.createElement('button');
      card.className = 'amulet-card';
      card.dataset.realm = amulet.realm;
      card.setAttribute('aria-label', `${amulet.name}, ${amulet.price} Душ. Посмотреть свойства`);
      const mark = document.createElement('span');
      mark.className = 'amulet-mark';
      mark.setAttribute('aria-hidden', 'true');
      mark.textContent = amulet.symbol;
      const realm = document.createElement('span');
      realm.className = 'amulet-realm';
      realm.textContent = realmName(amulet.realm);
      const heading = document.createElement('h3');
      heading.textContent = amulet.name;
      const bonus = document.createElement('p');
      bonus.className = 'bonus';
      bonus.textContent = amulet.bonuses.slice(0, 2).join(' · ');
      const price = document.createElement('span');
      price.className = 'price';
      price.textContent = `${priceFormat.format(amulet.price)} Душ`;
      card.append(mark, realm, heading, bonus, price);
      card.addEventListener('click', () => showAmulet(amulet));
      grid.append(card);
    });
    document.querySelector('#empty-catalog').hidden = matches.length > 0;
    document.querySelector('#catalog-count').textContent = matches.length > visible.length
      ? `${visible.length} из ${amuletCount(matches.length)}` : amuletCount(matches.length);
    expandButton.hidden = matches.length <= 8;
    expandButton.setAttribute('aria-expanded', String(expanded));
    expandButton.textContent = expanded ? 'Свернуть каталог' : `Показать все ${matches.length}`;
  }

  document.querySelectorAll('[data-filter]').forEach(button => {
    button.addEventListener('click', () => {
      filter = button.dataset.filter;
      expanded = false;
      document.querySelectorAll('[data-filter]').forEach(item => {
        const active = item === button;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', String(active));
      });
      renderCatalog();
    });
  });
  search.addEventListener('input', () => { expanded = false; renderCatalog(); });
  expandButton.addEventListener('click', () => {
    expanded = !expanded;
    renderCatalog();
    if (!expanded) document.querySelector('#amulets').scrollIntoView({ block: 'start' });
  });

  selectSchool('fire');
  renderCatalog();
})();
