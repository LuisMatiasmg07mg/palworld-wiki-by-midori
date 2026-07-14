// Variables globales
let palsData = [];
let palsMap = new Map(); // Mapa de Key -> Pal Object
let breedingData = {};
let currentCalculatorMode = 'parents';

// URLs de la API Comunitaria (Github Raw)
const URL_PALS = 'https://raw.githubusercontent.com/mlg404/palworld-paldex-api/main/src/pals.json';
const URL_BREEDING = 'https://raw.githubusercontent.com/mlg404/palworld-paldex-api/main/src/breeding.json';
const IMG_BASE_URL = 'https://raw.githubusercontent.com/mlg404/palworld-paldex-api/main';

// DOM Elements - Paldex
const gridContainer = document.getElementById('paldexGrid');
const searchInput = document.getElementById('searchInput');
const elementFilter = document.getElementById('elementFilter');

// DOM Elements - Modal
const modal = document.getElementById('palModal');
const modalBody = document.getElementById('modalBody');

// DOM Elements - Calculator
const parent1Select = document.getElementById('parent1-select');
const parent2Select = document.getElementById('parent2-select');
const targetSelect = document.getElementById('target-select');
const parent1Display = document.getElementById('parent1-display');
const parent2Display = document.getElementById('parent2-display');
const childDisplay = document.getElementById('child-display');
const targetResultsList = document.getElementById('target-results-list');

// DOM Elements - Locations
const locSearchInput = document.getElementById('loc-searchInput');
const locPalList = document.getElementById('loc-pal-list');
const locContent = document.getElementById('locations-content');

// === INICIALIZACIÓN ===
async function initApp() {
    try {
        const [palsRes, breedRes] = await Promise.all([
            fetch(URL_PALS),
            fetch(URL_BREEDING)
        ]);

        palsData = await palsRes.json();
        breedingData = await breedRes.json();

        // Procesar datos
        palsData.forEach(pal => {
            // Arreglar URLs de imágenes
            if (pal.image && pal.image.startsWith('/public')) {
                pal.imageUrl = IMG_BASE_URL + pal.image;
            } else {
                pal.imageUrl = pal.imageWiki; // Fallback
            }
            palsMap.set(pal.key, pal);
        });

        // Inicializar vistas
        initNavigation();
        
        // Paldex
        renderPaldex(palsData);
        searchInput.addEventListener('input', filterPaldex);
        elementFilter.addEventListener('change', filterPaldex);

        // Calculadora
        initCalculator();

        // Ubicaciones
        initLocations();

    } catch (error) {
        console.error("Error cargando los datos:", error);
        gridContainer.innerHTML = '<p class="text-muted" style="text-align:center; grid-column:1/-1;">Error de conexión. No se pudieron cargar los datos.</p>';
    }
}

// === NAVEGACIÓN ===
function initNavigation() {
    const tabs = document.querySelectorAll('#nav-tabs a');
    const views = document.querySelectorAll('.view-section');

    tabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = tab.getAttribute('data-target');
            
            // Update tabs
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            // Update views
            views.forEach(v => {
                v.style.display = 'none';
                v.classList.remove('active');
            });
            const activeView = document.getElementById(targetId);
            activeView.style.display = 'block';
            setTimeout(() => activeView.classList.add('active'), 50);
        });
    });
}

// === PALDEX VIEW ===
function renderPaldex(pals) {
    gridContainer.innerHTML = '';
    if (pals.length === 0) {
        gridContainer.innerHTML = '<p class="text-muted" style="text-align:center; grid-column:1/-1;">No se encontraron Pals.</p>';
        return;
    }

    const fragment = document.createDocumentFragment();
    pals.forEach((pal, index) => {
        const card = document.createElement('div');
        card.className = 'pal-card panel';
        card.style.animationDelay = `${index * 0.03}s`; // Stagger animation
        
        const elementsHtml = pal.types.map(type => 
            `<span class="element-badge" style="background-color: var(--el-${type.name})">${type.name}</span>`
        ).join('');

        card.innerHTML = `
            <div class="pal-image-container">
                <img src="${pal.imageUrl}" alt="${pal.name}" loading="lazy">
            </div>
            <div class="pal-info">
                <div class="pal-id">No. ${pal.key}</div>
                <h3 class="pal-name">${pal.name}</h3>
                <div class="pal-elements">${elementsHtml}</div>
            </div>
        `;
        
        card.addEventListener('click', () => openPaldexModal(pal));
        fragment.appendChild(card);
    });
    gridContainer.appendChild(fragment);
}

function filterPaldex() {
    const term = searchInput.value.toLowerCase();
    const filter = elementFilter.value;

    const filtered = palsData.filter(pal => {
        const matchText = pal.name.toLowerCase().includes(term) || pal.key.includes(term);
        const matchElement = filter === 'all' || pal.types.some(t => t.name === filter);
        return matchText && matchElement;
    });
    renderPaldex(filtered);
}

function openPaldexModal(pal) {
    const elementsHtml = pal.types.map(t => 
        `<span class="element-badge" style="background-color: var(--el-${t.name}); margin-right: 5px;">${t.name}</span>`
    ).join('');

    const worksHtml = (pal.suitability || []).map(w => 
        `<span style="display:inline-block; margin-right:10px; color:var(--text-muted);"><img src="${IMG_BASE_URL}${w.image}" width="16" style="vertical-align:middle;"> ${w.type} Lv.${w.level}</span>`
    ).join('');

    modalBody.innerHTML = `
        <div class="modal-header-info">
            <div class="pal-image-container" style="width: 120px; height: 120px;">
                <img src="${pal.imageUrl}" alt="${pal.name}">
            </div>
            <div class="modal-details">
                <div class="pal-id">No. ${pal.key}</div>
                <h2>${pal.name}</h2>
                <div style="margin-bottom:10px;">${elementsHtml}</div>
                <p class="description">${pal.description}</p>
            </div>
        </div>
        <div class="modal-grid">
            <div class="info-section">
                <h3>🛠️ Aptitudes de Trabajo</h3>
                <div style="margin-top:10px;">
                    ${worksHtml || '<p class="text-muted">Ninguna.</p>'}
                </div>
            </div>
            <div class="info-section">
                <h3>⚔️ Estadísticas Base</h3>
                <ul class="text-muted" style="list-style:none; line-height:1.8;">
                    <li><strong>HP:</strong> ${pal.stats?.hp || '?'}</li>
                    <li><strong>Ataque Melee:</strong> ${pal.stats?.attack?.melee || '?'}</li>
                    <li><strong>Ataque Rango:</strong> ${pal.stats?.attack?.ranged || '?'}</li>
                    <li><strong>Defensa:</strong> ${pal.stats?.defense || '?'}</li>
                </ul>
            </div>
        </div>
    `;
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

document.getElementById('closeModal').addEventListener('click', () => {
    modal.classList.remove('active');
    document.body.style.overflow = '';
});

// === CALCULADORA ===
function initCalculator() {
    // Llenar Selects
    let options = '<option value="">Selecciona un Pal...</option>';
    
    // Sort by key
    const sortedPals = [...palsData].sort((a, b) => a.key.localeCompare(b.key));
    sortedPals.forEach(pal => {
        options += `<option value="${pal.key}">#${pal.key} - ${pal.name}</option>`;
    });

    parent1Select.innerHTML = options;
    parent2Select.innerHTML = options;
    targetSelect.innerHTML = options;

    // Tabs Calculator
    const calcTabs = document.querySelectorAll('.calc-tab');
    calcTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            calcTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            document.getElementById('calc-mode-parents').style.display = 'none';
            document.getElementById('calc-mode-target').style.display = 'none';
            
            currentCalculatorMode = tab.getAttribute('data-mode');
            document.getElementById(`calc-mode-${currentCalculatorMode}`).style.display = 'block';
        });
    });

    // Eventos
    parent1Select.addEventListener('change', calculateChild);
    parent2Select.addEventListener('change', calculateChild);
    targetSelect.addEventListener('change', calculateTarget);
}

function renderPalBox(key, elementId) {
    const el = document.getElementById(elementId);
    if (!key) {
        el.innerHTML = '?';
        el.classList.add('empty');
        return;
    }
    const pal = palsMap.get(key);
    el.classList.remove('empty');
    el.innerHTML = `
        <img src="${pal.imageUrl}" alt="${pal.name}">
        <span>${pal.name}</span>
    `;
}

function calculateChild() {
    const p1 = parent1Select.value;
    const p2 = parent2Select.value;
    
    renderPalBox(p1, 'parent1-display');
    renderPalBox(p2, 'parent2-display');

    if (!p1 || !p2) {
        renderPalBox('', 'child-display');
        return;
    }

    // Buscar el hijo recorriendo breedingData
    let childKey = null;
    for (const [child, combos] of Object.entries(breedingData)) {
        for (const combo of combos) {
            if ((combo[0] === p1 && combo[1] === p2) || (combo[0] === p2 && combo[1] === p1)) {
                childKey = child;
                break;
            }
        }
        if (childKey) break;
    }

    renderPalBox(childKey, 'child-display');
}

function calculateTarget() {
    const target = targetSelect.value;
    targetResultsList.innerHTML = '';
    renderPalBox(target, 'target-display');

    if (!target) {
        targetResultsList.innerHTML = '<p class="text-muted" style="text-align:center;">Selecciona un Pal objetivo para ver sus combinaciones de crianza.</p>';
        return;
    }

    const combos = breedingData[target] || [];
    if (combos.length === 0) {
        targetResultsList.innerHTML = '<p class="text-muted" style="text-align:center;">No hay combinaciones conocidas para obtener a este Pal por crianza.</p>';
        return;
    }

    const fragment = document.createDocumentFragment();
    
    // Mostrar solo primeras 50 combinaciones para no saturar el DOM
    const limitCombos = combos.slice(0, 50);
    
    limitCombos.forEach((combo, index) => {
        const p1 = palsMap.get(combo[0]);
        const p2 = palsMap.get(combo[1]);
        if (!p1 || !p2) return;

        const div = document.createElement('div');
        div.className = 'combo-item';
        div.style.animationDelay = `${index * 0.05}s`; // Stagger animation
        div.innerHTML = `
            <div class="combo-pal">
                <img src="${p1.imageUrl}" alt="${p1.name}"> <span>${p1.name}</span>
            </div>
            <div class="combo-plus">+</div>
            <div class="combo-pal">
                <img src="${p2.imageUrl}" alt="${p2.name}"> <span>${p2.name}</span>
            </div>
        `;
        fragment.appendChild(div);
    });

    if (combos.length > 50) {
        const p = document.createElement('p');
        p.className = 'text-muted';
        p.style.textAlign = 'center';
        p.style.marginTop = '10px';
        p.innerText = `... y ${combos.length - 50} combinaciones más. Mostrando las 50 principales.`;
        fragment.appendChild(p);
    }

    targetResultsList.appendChild(fragment);
}

// === UBICACIONES ===
function initLocations() {
    renderLocationsList(palsData);
    
    locSearchInput.addEventListener('input', () => {
        const term = locSearchInput.value.toLowerCase();
        const filtered = palsData.filter(pal => pal.name.toLowerCase().includes(term));
        renderLocationsList(filtered);
    });
}

function renderLocationsList(pals) {
    locPalList.innerHTML = '';
    pals.forEach((pal, index) => {
        const li = document.createElement('li');
        li.className = 'loc-pal-item';
        li.style.animationDelay = `${index * 0.02}s`; // Super fast stagger for sidebar
        li.innerHTML = `<img src="${pal.imageUrl}"> <span>${pal.name}</span>`;
        
        li.addEventListener('click', () => {
            document.querySelectorAll('.loc-pal-item').forEach(el => el.classList.remove('active'));
            li.classList.add('active');
            showLocationDetails(pal);
        });
        
        locPalList.appendChild(li);
    });
}

function showLocationDetails(pal) {
    const dropsHtml = (pal.drops || []).map(d => `<span class="loc-tag">${d}</span>`).join('') || '<span class="text-muted">Ninguno</span>';
    
    // Map URLs
    const mapDayUrl = `${IMG_BASE_URL}/public/images/maps/${pal.key}-day.png`;
    const mapNightUrl = `${IMG_BASE_URL}/public/images/maps/${pal.key}-night.png`;

    locContent.innerHTML = `
        <div class="loc-detail-header">
            <img src="${pal.imageUrl}" alt="${pal.name}">
            <div>
                <h2 style="margin-bottom:5px;">${pal.name}</h2>
                <span class="text-muted">Paldeck No. ${pal.key}</span>
            </div>
        </div>
        
        <div class="time-section day">
            <h3>☀️ Hábitat de Día</h3>
            <div style="background: #12121a; border: 1px solid var(--card-border); border-radius: 8px; padding: 10px; text-align: center;">
                <img src="${mapDayUrl}" alt="Mapa de Día ${pal.name}" style="max-width: 100%; height: auto; border-radius: 4px;" onerror="this.parentElement.innerHTML='<p class=\\'text-muted\\'>Sin apariciones de día comprobadas.</p>'">
            </div>
        </div>
        
        <div class="time-section night">
            <h3>🌙 Hábitat de Noche</h3>
            <div style="background: #12121a; border: 1px solid var(--card-border); border-radius: 8px; padding: 10px; text-align: center;">
                <img src="${mapNightUrl}" alt="Mapa de Noche ${pal.name}" style="max-width: 100%; height: auto; border-radius: 4px;" onerror="this.parentElement.innerHTML='<p class=\\'text-muted\\'>Sin apariciones de noche comprobadas.</p>'">
            </div>
        </div>

        <div style="margin-top: 30px;">
            <h3 style="margin-bottom: 15px; border-bottom: 1px solid var(--card-border); padding-bottom: 5px;">🎁 Drops Posibles (Al derrotar/capturar)</h3>
            <div class="loc-tags">
                ${dropsHtml}
            </div>
        </div>
    `;

    // Reset animation
    locContent.classList.remove('animate-fade');
    void locContent.offsetWidth; // Trigger reflow
    locContent.classList.add('animate-fade');
}

// Iniciar aplicación
document.addEventListener('DOMContentLoaded', initApp);
