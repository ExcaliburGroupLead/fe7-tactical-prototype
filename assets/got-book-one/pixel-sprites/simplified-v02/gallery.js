(() => {
  'use strict';
  const data = JSON.parse(document.getElementById('sprite-roster').textContent);
  const entries = data.entries || [];
  const grid = document.getElementById('sprite-grid');
  const search = document.getElementById('search');
  const collection = document.getElementById('collection');
  const region = document.getElementById('region');
  const availability = new Map();
  const cards = [];

  function localPath(path) {
    if (!path) return '';
    const edition = 'assets/got-book-one/pixel-sprites/simplified-v02/';
    const sprites = 'assets/got-book-one/pixel-sprites/';
    const boards = 'assets/got-book-one/';
    if (path.startsWith(edition)) return path.slice(edition.length);
    if (path.startsWith(sprites)) return '../' + path.slice(sprites.length);
    if (path.startsWith(boards)) return '../../' + path.slice(boards.length);
    return path;
  }
  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function addOptions(select, pairs) {
    const unique = new Map(pairs.filter(([key]) => key));
    for (const [value, label] of [...unique].sort((a, b) => a[1].localeCompare(b[1]))) {
      const option = element('option', '', label);
      option.value = value;
      select.append(option);
    }
  }
  addOptions(collection, entries.map(entry => [entry.group_key, entry.group_name]));
  const regionNames = {north: 'The North', vale: 'The Vale', riverlands: 'The Riverlands', westerlands: 'The Westerlands', reach: 'The Reach', stormlands: 'The Stormlands', dorne: 'Dorne', crownlands: 'The Crownlands', 'iron-islands': 'The Iron Islands', iron_islands: 'The Iron Islands', 'free-folk': 'Free Folk · Beyond the Wall', free_folk: 'Free Folk · Beyond the Wall', beyond_the_wall: 'Beyond the Wall'};
  addOptions(region, entries.map(entry => [entry.region, regionNames[entry.region] || String(entry.region || '').replaceAll('_', ' ')]));

  function updateCounts() {
    const shown = cards.filter(card => !card.node.hidden).length;
    const ready = [...availability.values()].filter(state => state === 'ready').length;
    const checked = [...availability.values()].filter(state => state !== 'checking').length;
    document.getElementById('result-count').textContent = `${shown} of ${entries.length} designs shown`;
    document.getElementById('availability').textContent = `${ready} of ${entries.length} sprites available${checked < entries.length ? ' · checking files…' : ' · review pending'}`;
    document.getElementById('empty').hidden = shown > 0 || entries.length === 0;
  }
  function applyFilters() {
    const needle = search.value.trim().toLocaleLowerCase();
    for (const card of cards) {
      card.node.hidden = Boolean((collection.value && card.entry.group_key !== collection.value) || (region.value && card.entry.region !== region.value) || (needle && !card.searchText.includes(needle)));
    }
    updateCounts();
  }

  for (const entry of entries) {
    const nativePath = localPath(entry.native_path || `native/${entry.id}.png`);
    const card = element('article', 'sprite-card');
    card.id = entry.id;
    card.dataset.spriteId = entry.id;
    const head = element('header', 'card-head');
    head.append(element('p', 'card-kicker', entry.group_name || entry.kind || 'Character'));
    const title = element('h2', '', entry.name);
    title.id = `${entry.id}-title`;
    card.setAttribute('aria-labelledby', title.id);
    head.append(title, element('p', 'card-subtitle', entry.role || entry.kind || 'Static idle'));
    card.append(head);

    const stage = element('div', 'preview-stage');
    stage.setAttribute('aria-label', `Enlarged sprite for ${entry.name}`);
    stage.tabIndex = 0;
    const magnified = element('div', 'magnified');
    const large = element('img', 'pixel-image enlarged');
    large.alt = `${entry.name}, static three-quarter-front idle sprite`;
    large.width = 64;
    large.height = 64;
    large.hidden = true;
    const unavailable = element('p', 'unavailable', 'Checking sprite file…');
    magnified.append(large, unavailable);
    stage.append(magnified);
    card.append(stage);

    const nativeRow = element('div', 'native-row');
    const nativeFrame = element('div', 'native-frame');
    const small = element('img', 'pixel-image native');
    small.alt = `${entry.name} at native 64 by 64 pixel size`;
    small.width = 64;
    small.height = 64;
    small.hidden = true;
    nativeFrame.append(small);
    const nativeCopy = element('div', 'native-copy');
    nativeCopy.append(element('strong', '', 'Native 1× · 64 × 64'), element('span', '', 'Static idle · one frame'));
    const status = element('span', 'status-line', 'Sprite pending review');
    nativeCopy.append(status);
    nativeRow.append(nativeFrame, nativeCopy);
    card.append(nativeRow);

    const bottom = element('div', 'card-bottom');
    const links = element('div', 'card-links');
    const download = element('a', 'download disabled', 'PNG being prepared');
    download.setAttribute('aria-disabled', 'true');
    download.tabIndex = -1;
    download.download = `${entry.id}.png`;
    links.append(download);
    const previous = element('a', '', 'Previous sprite ↗');
    previous.href = `../index.html#${encodeURIComponent(entry.id)}`;
    previous.title = `Compare ${entry.name} in the previous edition`;
    links.append(previous);
    const sourcePaths = [...new Set([entry.source_model_path, entry.source_details_path].filter(Boolean))];
    sourcePaths.forEach((path, index) => {
      const source = element('a', '', index === 0 ? 'Source board ↗' : 'Source details ↗');
      source.href = localPath(path);
      source.title = `Open ${entry.name}'s ${index === 0 ? 'model' : 'detail'} source sheet`;
      links.append(source);
    });
    const sourceStatus = element('div', 'source-links', entry.source_approval_status === 'approved_for_sprite_production' ? 'Source approved for production · sprite pending review' : 'Source approval: see roster · sprite pending review');
    bottom.append(links, sourceStatus);
    card.append(bottom);
    grid.append(card);
    availability.set(entry.id, 'checking');
    cards.push({entry, node: card, searchText: [entry.name, entry.role, entry.region, entry.group_name, entry.kind, entry.id].filter(Boolean).join(' ').toLocaleLowerCase()});

    large.addEventListener('load', () => {
      const correctSize = large.naturalWidth === 64 && large.naturalHeight === 64;
      availability.set(entry.id, correctSize ? 'ready' : 'unexpected-size');
      card.dataset.fileStatus = correctSize ? 'ready' : 'unexpected-size';
      large.hidden = !correctSize;
      small.hidden = !correctSize;
      unavailable.hidden = correctSize;
      if (!correctSize) {
        unavailable.textContent = `Unexpected size: ${large.naturalWidth} × ${large.naturalHeight}. Open the PNG for inspection.`;
        status.textContent = 'Size needs review';
      }
      download.href = nativePath;
      download.textContent = 'Download PNG ↓';
      download.classList.remove('disabled');
      download.removeAttribute('aria-disabled');
      download.removeAttribute('tabindex');
      updateCounts();
    });
    large.addEventListener('error', () => {
      availability.set(entry.id, 'missing');
      card.dataset.fileStatus = 'missing';
      unavailable.textContent = 'Sprite being prepared';
      status.textContent = 'Awaiting sprite file';
      large.hidden = true;
      small.hidden = true;
      updateCounts();
    });
    small.src = nativePath;
    large.src = nativePath;
  }
  for (const field of [search, collection, region]) field.addEventListener(field === search ? 'input' : 'change', applyFilters);
  document.getElementById('clear').addEventListener('click', () => {
    search.value = '';
    collection.value = '';
    region.value = '';
    applyFilters();
    search.focus();
  });
  for (const attribute of ['zoom', 'background']) {
    for (const button of document.querySelectorAll(`button[data-${attribute}]`)) {
      button.addEventListener('click', () => {
        document.body.dataset[attribute] = button.dataset[attribute];
        document.querySelectorAll(`button[data-${attribute}]`).forEach(other => other.setAttribute('aria-pressed', String(other === button)));
      });
    }
  }
  updateCounts();
})();
