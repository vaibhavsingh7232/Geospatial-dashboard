/* ── GeoAsset Dashboard — app.js ─────────────────────────────────────── */

// ── Colour config ──────────────────────────────────────────────────────────
const TYPE_COLORS = {
    Energy:         '#f0883e',
    Infrastructure: '#58a6ff',
    Security:       '#bc8cff',
    Telecom:        '#39d353',
    Transport:      '#ffa657',
    Environment:    '#79c0ff',
  };
  const TYPE_ICONS = {
    Energy:         'fa-bolt',
    Infrastructure: 'fa-building',
    Security:       'fa-shield-halved',
    Telecom:        'fa-tower-broadcast',
    Transport:      'fa-car',
    Environment:    'fa-leaf',
  };
  const STATUS_COLORS = {
    Active:      '#3fb950',
    Inactive:    '#f85149',
    Maintenance: '#d29922',
  };
  
  // ── Map setup ──────────────────────────────────────────────────────────────
  const TILES = {
    streets:   'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  };
  
  const map = L.map('map', { zoomControl: false }).setView([28.62, 77.21], 12);
  
  let currentTileLayer = L.tileLayer(TILES.streets, {
    attribution: '© <a href="https://www.openstreetmap.org/">OpenStreetMap</a>',
    maxZoom: 19,
  }).addTo(map);
  
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  
  // ── State ──────────────────────────────────────────────────────────────────
  let allAssets   = [];
  let markerMap   = {};   // id → L.marker
  let selectedId  = null;
  let clickLatLng = null;
  
  // ── Custom marker factory ──────────────────────────────────────────────────
  function makeIcon(asset) {
    const color = TYPE_COLORS[asset.asset_type] || '#58a6ff';
    const icon  = TYPE_ICONS[asset.asset_type]  || 'fa-circle';
    const size  = 34;
    const html  = `
      <div class="custom-marker" style="width:${size}px;height:${size}px;background:${color};">
        <i class="fa-solid ${icon}"></i>
      </div>`;
    return L.divIcon({ html, className: '', iconSize: [size, size], iconAnchor: [size/2, size], popupAnchor: [0, -size] });
  }
  
  // ── Popup HTML ─────────────────────────────────────────────────────────────
  function popupHTML(a) {
    const sc = STATUS_COLORS[a.status] || '#8b949e';
    return `
      <div class="popup-name">${a.name}</div>
      <div class="popup-type">${a.asset_type}</div>
      <div class="popup-coords">📍 ${a.latitude.toFixed(5)}, ${a.longitude.toFixed(5)}</div>
      <div class="popup-status"><span style="width:8px;height:8px;border-radius:50%;background:${sc};display:inline-block"></span>${a.status}</div>
      <div style="margin-top:10px;display:flex;gap:6px;">
        <button class="btn btn-ghost btn-sm" onclick="openInfoPanel(${a.id})">Details</button>
        <button class="btn btn-primary btn-sm" onclick="openEditModal(${a.id})">Edit</button>
      </div>`;
  }
  
  // ── Load & render assets ───────────────────────────────────────────────────
  async function loadAssets(params = {}) {
    const qs = new URLSearchParams(params).toString();
    const res  = await fetch(`/api/assets${qs ? '?' + qs : ''}`);
    const data = await res.json();
    allAssets  = data.assets;
  
    renderAssetList(allAssets);
    renderMarkers(allAssets);
    updateBadge(allAssets.length);
  }
  
  function renderMarkers(assets) {
    // Remove old markers
    Object.values(markerMap).forEach(m => map.removeLayer(m));
    markerMap = {};
  
    assets.forEach(a => {
      const marker = L.marker([a.latitude, a.longitude], { icon: makeIcon(a) })
        .bindPopup(popupHTML(a), { maxWidth: 260 })
        .addTo(map);
  
      marker.on('click', () => {
        selectedId = a.id;
        highlightListItem(a.id);
      });
      markerMap[a.id] = marker;
    });
  }
  
  function renderAssetList(assets) {
    const list = document.getElementById('assetList');
    if (!assets.length) {
      list.innerHTML = '<div class="loading-spinner">No assets found</div>';
      return;
    }
    list.innerHTML = assets.map(a => {
      const tc = TYPE_COLORS[a.asset_type] || '#58a6ff';
      const sc = STATUS_COLORS[a.status]   || '#8b949e';
      return `
        <div class="asset-item" id="item-${a.id}" onclick="focusAsset(${a.id})">
          <div class="asset-item-header">
            <span class="asset-item-name">${a.name}</span>
            <span class="asset-type-badge" style="background:${tc}22;color:${tc}">${a.asset_type}</span>
          </div>
          <div class="asset-item-coords">${a.latitude.toFixed(4)}, ${a.longitude.toFixed(4)}</div>
          <div class="asset-item-status status-${a.status}">
            <span class="status-dot" style="background:${sc}"></span>
            <span style="color:${sc};font-size:12px">${a.status}</span>
          </div>
        </div>`;
    }).join('');
  }
  
  function focusAsset(id) {
    const a = allAssets.find(x => x.id === id);
    if (!a) return;
    map.setView([a.latitude, a.longitude], 15, { animate: true });
    markerMap[id]?.openPopup();
    highlightListItem(id);
    selectedId = id;
  }
  
  function highlightListItem(id) {
    document.querySelectorAll('.asset-item').forEach(el => el.classList.remove('selected'));
    document.getElementById(`item-${id}`)?.classList.add('selected');
  }
  
  function updateBadge(n) {
    document.getElementById('assetCount').textContent = n;
  }
  
  // ── Stats ──────────────────────────────────────────────────────────────────
  async function loadStats() {
    const res  = await fetch('/api/stats');
    const data = await res.json();
    document.getElementById('statTotal').textContent    = data.total;
    document.getElementById('statActive').textContent   = data.active;
    document.getElementById('statMaint').textContent    = data.maintenance;
    document.getElementById('statInactive').textContent = data.inactive;
    renderTypeBar(data.by_type);
  }
  
  function renderTypeBar(types) {
    const bar = document.getElementById('typeBar');
    bar.innerHTML = types.map(t => {
      const c = TYPE_COLORS[t.type] || '#58a6ff';
      const i = TYPE_ICONS[t.type]  || 'fa-circle';
      return `
        <div class="type-pill" style="background:${c}22;border:1px solid ${c}44;" onclick="filterByType('${t.type}')">
          <i class="fa-solid ${i}" style="color:${c};font-size:11px"></i>
          <span style="color:${c}">${t.type}</span>
          <span class="badge" style="background:${c}33;color:${c}">${t.count}</span>
        </div>`;
    }).join('');
  }
  
  function filterByType(type) {
    document.getElementById('typeFilter').value = type;
    applyFilters();
  }
  
  // ── Filters ────────────────────────────────────────────────────────────────
  function applyFilters() {
    const search = document.getElementById('searchInput').value.trim();
    const type   = document.getElementById('typeFilter').value;
    const status = document.getElementById('statusFilter').value;
    const params = {};
    if (search) params.search = search;
    if (type   && type   !== 'All') params.type   = type;
    if (status && status !== 'All') params.status = status;
    loadAssets(params);
  }
  
  document.getElementById('applyFilters').addEventListener('click', applyFilters);
  document.getElementById('resetFilters').addEventListener('click', () => {
    document.getElementById('searchInput').value = '';
    document.getElementById('typeFilter').value  = 'All';
    document.getElementById('statusFilter').value= 'All';
    loadAssets();
  });
  document.getElementById('searchInput').addEventListener('keyup', e => {
    if (e.key === 'Enter') applyFilters();
  });
  
  // ── Add / Edit Modal ───────────────────────────────────────────────────────
  function openAddModal(lat = '', lng = '') {
    document.getElementById('modalTitle').textContent = 'Add New Asset';
    document.getElementById('assetId').value   = '';
    document.getElementById('assetName').value  = '';
    document.getElementById('assetType').value  = 'Energy';
    document.getElementById('assetStatus').value= 'Active';
    document.getElementById('assetLat').value   = lat;
    document.getElementById('assetLng').value   = lng;
    document.getElementById('assetDesc').value  = '';
    document.getElementById('assetModal').classList.add('open');
  }
  
  function openEditModal(id) {
    const a = allAssets.find(x => x.id === id);
    if (!a) return;
    document.getElementById('modalTitle').textContent  = 'Edit Asset';
    document.getElementById('assetId').value    = a.id;
    document.getElementById('assetName').value  = a.name;
    document.getElementById('assetType').value  = a.asset_type;
    document.getElementById('assetStatus').value= a.status;
    document.getElementById('assetLat').value   = a.latitude;
    document.getElementById('assetLng').value   = a.longitude;
    document.getElementById('assetDesc').value  = a.description || '';
    document.getElementById('assetModal').classList.add('open');
    document.getElementById('infoPanel').classList.remove('open');
  }
  
  function closeModal() { document.getElementById('assetModal').classList.remove('open'); }
  document.getElementById('closeModal').addEventListener('click', closeModal);
  document.getElementById('cancelModal').addEventListener('click', closeModal);
  document.getElementById('addAssetBtn').addEventListener('click', () => openAddModal());
  
  document.getElementById('saveAsset').addEventListener('click', async () => {
    const id     = document.getElementById('assetId').value;
    const name   = document.getElementById('assetName').value.trim();
    const lat    = parseFloat(document.getElementById('assetLat').value);
    const lng    = parseFloat(document.getElementById('assetLng').value);
  
    if (!name || isNaN(lat) || isNaN(lng)) {
      showToast('Please fill in all required fields.', 'error'); return;
    }
  
    const body = {
      name:        name,
      asset_type:  document.getElementById('assetType').value,
      status:      document.getElementById('assetStatus').value,
      latitude:    lat,
      longitude:   lng,
      description: document.getElementById('assetDesc').value.trim(),
    };
  
    const url    = id ? `/api/assets/${id}` : '/api/assets';
    const method = id ? 'PUT' : 'POST';
    const res    = await fetch(url, { method, headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) });
    const data   = await res.json();
  
    if (res.ok) {
      showToast(id ? 'Asset updated!' : 'Asset added!', 'success');
      closeModal();
      loadAssets();
      loadStats();
    } else {
      showToast(data.error || 'Save failed.', 'error');
    }
  });
  
  // ── Info Panel ─────────────────────────────────────────────────────────────
  function openInfoPanel(id) {
    const a = allAssets.find(x => x.id === id);
    if (!a) return;
    const panel = document.getElementById('infoPanel');
    document.getElementById('infoPanelTitle').textContent = a.name;
    const tc = TYPE_COLORS[a.asset_type] || '#58a6ff';
    const sc = STATUS_COLORS[a.status]   || '#8b949e';
    document.getElementById('infoPanelBody').innerHTML = `
      <div class="info-row"><span class="info-key">Type</span>
        <span class="info-val"><span class="asset-type-badge" style="background:${tc}22;color:${tc}">${a.asset_type}</span></span></div>
      <div class="info-row"><span class="info-key">Status</span>
        <span class="info-val" style="color:${sc}">${a.status}</span></div>
      <div class="info-row"><span class="info-key">Coordinates</span>
        <span class="info-val info-coords">${a.latitude.toFixed(5)}, ${a.longitude.toFixed(5)}</span></div>
      <div class="info-row"><span class="info-key">Description</span>
        <span class="info-val" style="font-size:12px;color:#8b949e">${a.description || '—'}</span></div>
      <div class="info-row"><span class="info-key">Created</span>
        <span class="info-val">${a.created_at}</span></div>
      <div class="info-row"><span class="info-key">Updated</span>
        <span class="info-val">${a.updated_at}</span></div>
      <div class="info-actions">
        <button class="btn btn-ghost btn-sm" onclick="openEditModal(${a.id})"><i class="fa-solid fa-pen"></i> Edit</button>
        <button class="btn btn-sm" style="background:#f8514933;color:#f85149;border:1px solid #f8514966" onclick="deleteAsset(${a.id})"><i class="fa-solid fa-trash"></i> Delete</button>
      </div>`;
    panel.classList.add('open');
  }
  
  document.getElementById('closeInfoPanel').addEventListener('click', () => {
    document.getElementById('infoPanel').classList.remove('open');
  });
  
  // ── Delete ─────────────────────────────────────────────────────────────────
  async function deleteAsset(id) {
    if (!confirm('Delete this asset?')) return;
    const res = await fetch(`/api/assets/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Asset deleted.', 'success');
      document.getElementById('infoPanel').classList.remove('open');
      loadAssets();
      loadStats();
    }
  }
  
  // ── Nearby search ──────────────────────────────────────────────────────────
  document.getElementById('nearbyBtn').addEventListener('click', () => {
    document.getElementById('nearbyModal').classList.add('open');
  });
  document.getElementById('closeNearbyModal').addEventListener('click', () => {
    document.getElementById('nearbyModal').classList.remove('open');
  });
  document.getElementById('cancelNearby').addEventListener('click', () => {
    document.getElementById('nearbyModal').classList.remove('open');
  });
  
  document.getElementById('searchNearby').addEventListener('click', async () => {
    const lat    = parseFloat(document.getElementById('nearbyLat').value);
    const lng    = parseFloat(document.getElementById('nearbyLng').value);
    const radius = parseFloat(document.getElementById('nearbyRadius').value) || 5;
    if (isNaN(lat) || isNaN(lng)) { showToast('Enter valid coordinates.', 'error'); return; }
  
    const res  = await fetch(`/api/assets/nearby?lat=${lat}&lng=${lng}&radius=${radius}`);
    const data = await res.json();
    document.getElementById('nearbyModal').classList.remove('open');
  
    if (!data.nearby_assets?.length) { showToast('No assets found within radius.', 'error'); return; }
  
    // Draw a circle
    map.eachLayer(l => { if (l._isRadiusCircle) map.removeLayer(l); });
    const circle = L.circle([lat, lng], { radius: radius * 1000, color: '#58a6ff', fillOpacity: .08, weight: 2 }).addTo(map);
    circle._isRadiusCircle = true;
    map.fitBounds(circle.getBounds());
  
    // Highlight matching assets
    renderMarkers(data.nearby_assets);
    renderAssetList(data.nearby_assets);
    updateBadge(data.nearby_assets.length);
    showToast(`Found ${data.count} asset(s) within ${radius} km.`, 'success');
  });
  
  // ── Map coordinate display ─────────────────────────────────────────────────
  map.on('mousemove', e => {
    document.getElementById('coordDisplay').textContent =
      `📍 ${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}`;
  });
  
  // Click on map to set coordinates in add modal
  map.on('click', e => {
    if (document.getElementById('assetModal').classList.contains('open')) {
      document.getElementById('assetLat').value = e.latlng.lat.toFixed(6);
      document.getElementById('assetLng').value = e.latlng.lng.toFixed(6);
      showToast('Coordinates updated from map click.', 'success');
    }
  });
  
  // ── Layer switcher ─────────────────────────────────────────────────────────
  document.querySelectorAll('.layer-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.layer-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const key = btn.dataset.layer;
      map.removeLayer(currentTileLayer);
      currentTileLayer = L.tileLayer(
        TILES[key],
        key === 'streets'
          ? { attribution: '© OpenStreetMap', maxZoom: 19 }
          : { attribution: '© Esri', maxZoom: 19 }
      ).addTo(map);
    });
  });
  
  // ── Mobile sidebar toggle ──────────────────────────────────────────────────
  document.getElementById('mobileSidebarToggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });
  document.getElementById('sidebarToggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });
  
  // ── Toast ──────────────────────────────────────────────────────────────────
  function showToast(msg, type = 'info') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className   = `toast ${type} show`;
    setTimeout(() => t.classList.remove('show'), 3000);
  }
  
  // ── Init ───────────────────────────────────────────────────────────────────
  loadAssets();
  loadStats();