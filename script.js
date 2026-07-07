// kanban board
const KEY = 'kanban_data';
const COLS = ['todo', 'in-progress', 'done'];
const COL_IDS = { 'todo': 'todo', 'in-progress': 'progress', 'done': 'done' };
let data = [];

// --- data ---
function load() {
    const raw = localStorage.getItem(KEY);
    if (raw) { try { data = JSON.parse(raw); } catch { data = []; } }
    else {
        data = [
            { id: id(), text: 'welcome!', col: 'todo' },
            { id: id(), text: 'drag me', col: 'todo' },
            { id: id(), text: 'done ✅', col: 'done' },
        ];
    }
}
function save() { localStorage.setItem(KEY, JSON.stringify(data)); }
function id() { return Date.now().toString(36) + Math.random().toString(36).slice(2,6); }

function render() {
    COLS.forEach(c => {
        const el = document.getElementById(COL_IDS[c] + 'Cards');
        el.innerHTML = '';
        data.filter(d => d.col === c).forEach(d => el.appendChild(makeCard(d)));
    });
    count();
}

function makeCard(d) {
    const div = document.createElement('div');
    div.className = 'card';
    div.dataset.id = d.id;
    const p = document.createElement('p');
    p.textContent = d.text;
    const del = document.createElement('button');
    del.className = 'del-btn';
    del.textContent = '✕';
    del.onclick = e => { e.stopPropagation(); remove(d.id); };
    div.appendChild(p);
    div.appendChild(del);
    return div;
}

function count() {
    COLS.forEach(c => {
        document.getElementById(COL_IDS[c] + 'Count').textContent = data.filter(d => d.col === c).length;
    });
}

function add(text) {
    data.push({ id: id(), text: text.trim(), col: 'todo' });
    save(); render();
}
function remove(id) {
    data = data.filter(d => d.id !== id);
    save(); render();
}
function move(id, to) {
    const d = data.find(x => x.id === id);
    if (!d || d.col === to) return;
    d.col = to;
    save(); render();
}

// --- modal ---
const overlay = document.getElementById('overlay');
const input = document.getElementById('cardInput');
document.getElementById('addBtn').onclick = () => {
    overlay.classList.add('open');
    input.value = '';
    input.focus();
};
document.getElementById('cancelBtn').onclick = () => overlay.classList.remove('open');
overlay.onclick = e => { if (e.target === overlay) overlay.classList.remove('open'); };
document.getElementById('addConfirm').onclick = () => {
    const t = input.value.trim();
    if (t) { add(t); overlay.classList.remove('open'); }
};
input.onkeydown = e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); document.getElementById('addConfirm').click(); }
};

// --- drag (mouse + touch, unified via Pointer Events) ---
let drag = null;

document.onpointerdown = e => {
    const card = e.target.closest('.card');
    if (!card || e.target.closest('.del-btn')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();

    const rect = card.getBoundingClientRect();
    drag = {
        id: card.dataset.id,
        el: card,
        ox: e.clientX - rect.left,
        oy: e.clientY - rect.top,
        moved: false,
    };
    card.classList.add('dragging');

    // ghost
    const g = document.createElement('div');
    g.className = 'ghost';
    g.textContent = card.querySelector('p').textContent;
    g.style.left = (e.clientX - drag.ox) + 'px';
    g.style.top = (e.clientY - drag.oy) + 'px';
    document.body.appendChild(g);
    drag.ghost = g;
};

document.onpointermove = e => {
    if (!drag) return;
    drag.moved = true;
    drag.ghost.style.left = (e.clientX - drag.ox) + 'px';
    drag.ghost.style.top = (e.clientY - drag.oy) + 'px';

    // highlight column
    document.querySelectorAll('.column').forEach(el => el.classList.remove('highlight'));
    const col = document.elementFromPoint(e.clientX, e.clientY)?.closest('.column');
    if (col) col.classList.add('highlight');
};

document.onpointerup = e => {
    if (!drag) return;

    if (drag.ghost) drag.ghost.remove();
    if (drag.el) drag.el.classList.remove('dragging');
    document.querySelectorAll('.column').forEach(el => el.classList.remove('highlight'));

    if (drag.moved) {
        const col = document.elementFromPoint(e.clientX, e.clientY)?.closest('.column');
        if (col && col.dataset.col) {
            move(drag.id, col.dataset.col);
        }
    }
    drag = null;
};

document.onpointercancel = () => {
    if (!drag) return;
    if (drag.ghost) drag.ghost.remove();
    if (drag.el) drag.el.classList.remove('dragging');
    document.querySelectorAll('.column').forEach(el => el.classList.remove('highlight'));
    drag = null;
};

// --- go ---
load();
render();