let states = [];
let alphabet = [];
let startState = '';
let finalStates = [];
let transitions = [];
function showMsg(id, text, type) {
    const el = document.getElementById(id);
    el.className = 'msg ' + type;
    el.textContent = text;
    el.style.display = 'flex';
    if (type === 'success') setTimeout(() => el.style.display = 'none', 3000);
}
function clearMsg(id) { document.getElementById(id).style.display = 'none'; }
function populateDropdowns() {
    const startSel = document.getElementById('start-select');
    const trFrom = document.getElementById('tr-from');
    const trTo = document.getElementById('tr-to');
    const trSym = document.getElementById('tr-sym');

    [startSel, trFrom, trTo].forEach(sel => {
        sel.innerHTML = '';
        states.forEach(s => { const o = document.createElement('option'); o.value = s; o.textContent = s; sel.appendChild(o); });
    });
    startSel.addEventListener('change', () => drawDFA());
    trSym.innerHTML = '';
    alphabet.forEach(a => { const o = document.createElement('option'); o.value = a; o.textContent = a; trSym.appendChild(o); });
    const cbContainer = document.getElementById('final-states-checkboxes');
    cbContainer.innerHTML = '';
    states.forEach(s => {
        const lbl = document.createElement('label');
        lbl.className = 'cb-label';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.value = s;
        cb.addEventListener('change', () => {
            lbl.classList.toggle('checked', cb.checked);
            drawDFA();
        });
        lbl.appendChild(cb);
        lbl.appendChild(document.createTextNode(s));
        cbContainer.appendChild(lbl);
    });
}
function applyConfig() {
    clearMsg('config-msg');
    const sRaw = document.getElementById('states-input').value.trim();
    const aRaw = document.getElementById('alphabet-input').value.trim();
    if (!sRaw || !aRaw) return showMsg('config-msg', 'Please enter both states and alphabet.', 'error');

    states = sRaw.split(',').map(s => s.trim()).filter(Boolean);
    alphabet = aRaw.split(',').map(s => s.trim()).filter(Boolean);

    if (new Set(states).size !== states.length) return showMsg('config-msg', 'Duplicate states found.', 'error');
    if (new Set(alphabet).size !== alphabet.length) return showMsg('config-msg', 'Duplicate symbols found.', 'error');

    transitions = [];
    renderTransitions();
    populateDropdowns();
    showMsg('config-msg', `Config applied: ${states.length} states, ${alphabet.length} symbols.`, 'success');
}
function addTransition() {
    clearMsg('trans-msg');
    const from = document.getElementById('tr-from').value;
    const sym = document.getElementById('tr-sym').value;
    const to = document.getElementById('tr-to').value;
    if (!from || !sym || !to) return showMsg('trans-msg', 'Select From, Symbol, and To.', 'error');
    const dup = transitions.find(t => t.from === from && t.symbol === sym);
    if (dup) return showMsg('trans-msg', `Transition from ${from} on '${sym}' already exists (goes to ${dup.to}). Remove it first.`, 'error');
    transitions.push({ from, symbol: sym, to });
    renderTransitions();
    drawDFA();
}
function removeTransition(i) { transitions.splice(i, 1); renderTransitions(); drawDFA(); }
function renderTransitions() {
    const tbody = document.getElementById('trans-body');
    const empty = document.getElementById('trans-empty');
    tbody.innerHTML = '';
    empty.style.display = transitions.length ? 'none' : 'block';
    transitions.forEach((t, i) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td>${t.from}</td><td>${t.symbol}</td><td>${t.to}</td>
      <td><button class="del-btn" onclick="removeTransition(${i})">✕</button></td>`;
        tbody.appendChild(tr);
    });
}

function drawDFA() {
    const svg = document.getElementById('dfa-svg');
    const w = svg.clientWidth || 700;
    const h = 500;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);

    const curStart = document.getElementById('start-select').value;
    const curFinal = getSelectedFinalStates();
    const positions = {};

    const centerX = w / 2;
    const centerY = h / 2;

    const radius = Math.min(w, h) / 2 - (states.length * 5 + 60);

    const startIndex = states.indexOf(curStart);
    const angleOffset = -Math.PI - (2 * Math.PI * startIndex / states.length);

    states.forEach((s, i) => {
        const angle = (2 * Math.PI * i) / states.length + angleOffset;

        positions[s] = {
            x: centerX + radius * Math.cos(angle),
            y: centerY + radius * Math.sin(angle)
        };
    });

    let markup = `<defs>
    <marker id="ah" markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
      <polygon points="0 0,10 3.5,0 7" fill="#818cf8"/>
    </marker>
  </defs>`;
    const edgeMap = {};
    transitions.forEach(t => {
        const key = t.from + '->' + t.to;
        if (!edgeMap[key]) edgeMap[key] = [];
        edgeMap[key].push(t.symbol);
    });

    const R = 28;
    for (const key in edgeMap) {
        const [from, to] = key.split('->');
        const label = edgeMap[key].join(', ');
        const p1 = positions[from], p2 = positions[to];
        if (!p1 || !p2) continue;

        if (from === to) {
            const lx = p1.x, ly = p1.y - R;
            markup += `<path d="M${lx - 12},${ly} C${lx - 25},${ly - 45} ${lx + 25},${ly - 45} ${lx + 12},${ly}"
        fill="none" stroke="#818cf8" stroke-width="1.5" marker-end="url(#ah)"/>`;
            markup += `<text x="${lx}" y="${ly - 38}" text-anchor="middle" fill="#a78bfa"
        font-family="JetBrains Mono,monospace" font-size="12" font-weight="600">${label}</text>`;
        } else {
            const reverseKey = to + '->' + from;
            const hasReverse = edgeMap[reverseKey];
            const dx = p2.x - p1.x, dy = p2.y - p1.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const ux = dx / dist, uy = dy / dist;
            const sx = p1.x + ux * R, sy = p1.y + uy * R;
            const ex = p2.x - ux * R, ey = p2.y - uy * R;

            if (hasReverse) {
                const cx = (sx + ex) / 2 - uy * 30, cy_c = (sy + ey) / 2 + ux * 30;
                markup += `<path d="M${sx},${sy} Q${cx},${cy_c} ${ex},${ey}"
          fill="none" stroke="#818cf8" stroke-width="1.5" marker-end="url(#ah)"/>`;
                const tx = (sx + 2 * cx + ex) / 4, ty = (sy + 2 * cy_c + ey) / 4;
                markup += `<text x="${tx}" y="${ty - 6}" text-anchor="middle" fill="#a78bfa"
          font-family="JetBrains Mono,monospace" font-size="12" font-weight="600">${label}</text>`;
            } else {
                markup += `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}"
          stroke="#818cf8" stroke-width="1.5" marker-end="url(#ah)"/>`;
                const mx = (sx + ex) / 2 - uy * 14, my = (sy + ey) / 2 + ux * 14;
                markup += `<text x="${mx}" y="${my}" text-anchor="middle" fill="#a78bfa"
          font-family="JetBrains Mono,monospace" font-size="12" font-weight="600">${label}</text>`;
            }
        }
    }
    states.forEach(s => {
        const p = positions[s];
        const isFinal = curFinal.includes(s);
        const isStart = s === curStart;

        markup += `<circle cx="${p.x}" cy="${p.y}" r="${R}" fill="${isFinal ? 'rgba(99,102,241,0.15)' : 'rgba(26,26,46,0.9)'}"
      stroke="${isFinal ? '#a78bfa' : '#4a4a6a'}" stroke-width="2"/>`;
        if (isFinal) {
            markup += `<circle cx="${p.x}" cy="${p.y}" r="${R - 5}" fill="none"
        stroke="#a78bfa" stroke-width="1.5"/>`;
        }
        markup += `<text x="${p.x}" y="${p.y + 5}" text-anchor="middle" fill="#e2e2f0"
      font-family="Inter,sans-serif" font-size="13" font-weight="600">${s}</text>`;

        if (isStart) {
            markup += `<line x1="${p.x - R - 30}" y1="${p.y}" x2="${p.x - R}" y2="${p.y}"
        stroke="#22c55e" stroke-width="2" marker-end="url(#ah)"/>`;
            markup += `<text x="${p.x - R - 33}" y="${p.y + 4}" text-anchor="end" fill="#22c55e"
        font-family="Inter,sans-serif" font-size="10" font-weight="600">start</text>`;
        }
    });

    svg.innerHTML = markup;
}

function reUnion(a, b) {
    if (a === '∅') return b;
    if (b === '∅') return a;
    if (a === b) return a;
    return `${a}|${b}`;
}

function reConcat(a, b) {
    if (a === '∅' || b === '∅') return '∅';
    if (a === 'ε') return b;
    if (b === 'ε') return a;
    const aw = (a.includes('|') && !isWrapped(a)) ? `(${a})` : a;
    const bw = (b.includes('|') && !isWrapped(b)) ? `(${b})` : b;
    return `${aw}${bw}`;
}

function reStar(a) {
    if (a === '∅' || a === 'ε') return 'ε';
    if (a.length === 1) return `${a}*`;
    return `(${a})*`;
}

function isWrapped(s) {
    if (!s || s.length < 2) return false;
    if (s[0] !== '(' || s[s.length - 1] !== ')') return false;
    let d = 0;
    for (let i = 0; i < s.length - 1; i++) {
        if (s[i] === '(') d++; else if (s[i] === ')') d--;
        if (d === 0) return false;
    }
    return true;
}

function mkLit(ch) { return { type: 'lit', value: ch }; }
function mkEps() { return { type: 'eps' }; }
function mkEmpty() { return { type: 'empty' }; }
function mkUnion(a, b) { return { type: 'union', left: a, right: b }; }
function mkConcat(a, b) { return { type: 'concat', left: a, right: b }; }
function mkStar(a) { return { type: 'star', child: a }; }

function tokenize(s) {
    const tokens = [];
    let i = 0;
    while (i < s.length) {
        const ch = s[i];
        if (ch === '(') { tokens.push({ type: 'LPAREN' }); i++; }
        else if (ch === ')') { tokens.push({ type: 'RPAREN' }); i++; }
        else if (ch === '|') { tokens.push({ type: 'PIPE' }); i++; }
        else if (ch === '*') { tokens.push({ type: 'STAR' }); i++; }
        else if (ch === '+') { tokens.push({ type: 'PLUS' }); i++; }
        else if (ch === '?') { tokens.push({ type: 'QMARK' }); i++; }
        else if (ch === 'ε') { tokens.push({ type: 'EPS' }); i++; }
        else if (ch === '∅') { tokens.push({ type: 'EMPTY' }); i++; }
        else if (/\s/.test(ch)) { i++; }
        else { tokens.push({ type: 'LIT', value: ch }); i++; }
    }
    return tokens;
}

function parseRegex(s) {
    if (!s || s === '∅') return mkEmpty();
    if (s === 'ε') return mkEps();
    const tokens = tokenize(s);
    let pos = 0;
    function peek() { return pos < tokens.length ? tokens[pos] : null; }
    function consume() { return tokens[pos++]; }

    function parseExpr() {
        let node = parseConcat();
        while (peek() && peek().type === 'PIPE') {
            consume();
            const right = parseConcat();
            node = mkUnion(node, right);
        }
        return node;
    }

    function parseConcat() {
        let parts = [];
        while (peek() && peek().type !== 'PIPE' && peek().type !== 'RPAREN') {
            parts.push(parsePostfix());
        }
        if (parts.length === 0) return mkEps();
        let node = parts[0];
        for (let i = 1; i < parts.length; i++) {
            node = mkConcat(node, parts[i]);
        }
        return node;
    }

    function parsePostfix() {
        let node = parseAtom();
        while (peek() && (peek().type === 'STAR' || peek().type === 'PLUS' || peek().type === 'QMARK')) {
            const op = consume();
            if (op.type === 'STAR') node = mkStar(node);
            else if (op.type === 'PLUS') node = mkConcat(node, mkStar(JSON.parse(JSON.stringify(node))));
            else if (op.type === 'QMARK') node = mkUnion(mkEps(), node);
        }
        return node;
    }

    function parseAtom() {
        const t = peek();
        if (!t) return mkEps();
        if (t.type === 'LIT') { consume(); return mkLit(t.value); }
        if (t.type === 'EPS') { consume(); return mkEps(); }
        if (t.type === 'EMPTY') { consume(); return mkEmpty(); }
        if (t.type === 'LPAREN') {
            consume();
            const node = parseExpr();
            if (peek() && peek().type === 'RPAREN') consume();
            return node;
        }
        consume();
        return mkEps();
    }

    const ast = parseExpr();
    return ast;
}

function astToString(node) {
    if (!node) return 'ε';
    switch (node.type) {
        case 'lit': return node.value;
        case 'eps': return 'ε';
        case 'empty': return '∅';
        case 'union': {
            const l = astToString(node.left);
            const r = astToString(node.right);
            return `${l}|${r}`;
        }
        case 'concat': {
            let l = astToString(node.left);
            let r = astToString(node.right);
            if (node.left.type === 'union') l = `(${l})`;
            if (node.right.type === 'union') r = `(${r})`;
            return `${l}${r}`;
        }
        case 'star': {
            const c = astToString(node.child);
            if (node.child.type === 'lit' || node.child.type === 'eps') return `${c}*`;
            return `(${c})*`;
        }
        default: return '∅';
    }
}

function astEqual(a, b) {
    if (!a || !b) return a === b;
    if (a.type !== b.type) return false;
    switch (a.type) {
        case 'lit': return a.value === b.value;
        case 'eps': case 'empty': return true;
        case 'union': case 'concat': return astEqual(a.left, b.left) && astEqual(a.right, b.right);
        case 'star': return astEqual(a.child, b.child);
        default: return false;
    }
}

function flattenUnion(node) {
    if (node.type !== 'union') return [node];
    return [...flattenUnion(node.left), ...flattenUnion(node.right)];
}

function buildUnion(parts) {
    if (parts.length === 0) return mkEmpty();
    let node = parts[0];
    for (let i = 1; i < parts.length; i++) node = mkUnion(node, parts[i]);
    return node;
}

function flattenConcat(node) {
    if (node.type !== 'concat') return [node];
    return [...flattenConcat(node.left), ...flattenConcat(node.right)];
}

function buildConcat(parts) {
    if (parts.length === 0) return mkEps();
    let node = parts[0];
    for (let i = 1; i < parts.length; i++) node = mkConcat(node, parts[i]);
    return node;
}

function simplifyAST(node, steps) {
    if (!node) return mkEps();

    switch (node.type) {
        case 'union':
            node.left = simplifyAST(node.left, steps);
            node.right = simplifyAST(node.right, steps);
            break;
        case 'concat':
            node.left = simplifyAST(node.left, steps);
            node.right = simplifyAST(node.right, steps);
            break;
        case 'star':
            node.child = simplifyAST(node.child, steps);
            break;
    }

    const before = astToString(node);
    let result = node;

    if (node.type === 'union') {
        if (node.left.type === 'empty') { result = node.right; }
        else if (node.right.type === 'empty') { result = node.left; }
        else if (astEqual(node.left, node.right)) { result = node.left; }
        else if (node.right.type === 'eps' && node.left.type === 'star') { result = node.left; }
        else if (node.left.type === 'eps' && node.right.type === 'star') { result = node.right; }
        else {
            result = tryFactorUnion(node, steps);
        }
        if (result.type === 'union') {
            result = deduplicateUnion(result);
        }
    }

    if (result.type === 'concat') {
        if (result.left.type === 'empty' || result.right.type === 'empty') {
            result = mkEmpty();
        }
        else if (result.left.type === 'eps') { result = result.right; }
        else if (result.right.type === 'eps') { result = result.left; }
        else if (result.left.type === 'star' && result.right.type === 'star'
            && astEqual(result.left.child, result.right.child)) {
            result = result.left;
        }
    }

    if (result.type === 'star') {
        if (result.child.type === 'empty' || result.child.type === 'eps') {
            result = mkEps();
        }
        else if (result.child.type === 'star') {
            result = result.child;
        }
        else if (result.child.type === 'union') {
            const alts = flattenUnion(result.child);
            const nonEps = alts.filter(a => a.type !== 'eps');
            if (nonEps.length < alts.length) {

                if (nonEps.length === 0) result = mkEps();
                else if (nonEps.length === 1) result = mkStar(nonEps[0]);
                else result = mkStar(buildUnion(nonEps));
            }
        }
    }

    const after = astToString(result);
    if (before !== after && steps) {
        steps.push({ rule: identifyRule(node, result), before, after });
    }

    return result;
}

function identifyRule(before, after) {
    if (before.type === 'union') {
        if (before.left.type === 'empty' || before.right.type === 'empty') return 'R | ∅ = R';
        if (astEqual(before.left, before.right)) return 'R | R = R';
        if ((before.right.type === 'eps' && before.left.type === 'star') ||
            (before.left.type === 'eps' && before.right.type === 'star')) return 'R* | ε = R*';
        return 'Factor common terms';
    }
    if (before.type === 'concat') {
        if (before.left.type === 'empty' || before.right.type === 'empty') return 'R∅ = ∅';
        if (before.left.type === 'eps' || before.right.type === 'eps') return 'Rε = R';
        if (before.left.type === 'star' && before.right.type === 'star') return 'R*R* = R*';
        return 'Simplify concatenation';
    }
    if (before.type === 'star') {
        if (before.child.type === 'empty' || before.child.type === 'eps') return '∅*/ε* = ε';
        if (before.child.type === 'star') return '(R*)* = R*';
        if (before.child.type === 'union') return '(R|ε)* = R*';
        return 'Simplify star';
    }
    return 'Simplify expression';
}

function tryFactorUnion(node, steps) {
    if (node.type !== 'union') return node;

    const alts = flattenUnion(node);
    if (alts.length < 2) return node;

    const altParts = alts.map(a => flattenConcat(a));

    let prefixLen = 0;
    const minLen = Math.min(...altParts.map(p => p.length));
    for (let i = 0; i < minLen; i++) {
        const first = altParts[0][i];
        if (altParts.every(p => astEqual(p[i], first))) prefixLen = i + 1;
        else break;
    }

    if (prefixLen > 0) {
        const prefix = altParts[0].slice(0, prefixLen);
        const remainders = altParts.map(p => {
            const rest = p.slice(prefixLen);
            return rest.length === 0 ? mkEps() : buildConcat(rest);
        });
        const inner = buildUnion(remainders);
        const result = buildConcat([...prefix, inner.type === 'union' ? inner : inner]);
        if (inner.type !== 'eps' && inner.type !== 'union') return result;
        return result;
    }

    let suffixLen = 0;
    for (let i = 1; i <= minLen; i++) {
        const first = altParts[0][altParts[0].length - i];
        if (altParts.every(p => astEqual(p[p.length - i], first))) suffixLen = i;
        else break;
    }

    if (suffixLen > 0) {
        const suffix = altParts[0].slice(altParts[0].length - suffixLen);
        const remainders = altParts.map(p => {
            const rest = p.slice(0, p.length - suffixLen);
            return rest.length === 0 ? mkEps() : buildConcat(rest);
        });
        const inner = buildUnion(remainders);
        return buildConcat([inner, ...suffix]);
    }

    return node;
}

function deduplicateUnion(node) {
    const alts = flattenUnion(node);
    const unique = [];
    const seen = new Set();
    for (const a of alts) {
        const s = astToString(a);
        if (!seen.has(s)) {
            seen.add(s);
            unique.push(a);
        }
    }
    if (unique.length < alts.length) return buildUnion(unique);
    return node;
}

function fullSimplify(regex) {
    if (!regex || regex === '∅' || regex === '∅ (no strings accepted)') {
        return { original: regex, simplified: regex, steps: [] };
    }

    const allSteps = [];
    let ast = parseRegex(regex);
    let prev = '';
    let current = astToString(ast);
    let maxPasses = 10;

    while (maxPasses-- > 0) {
        prev = current;
        const passSteps = [];
        ast = simplifyAST(ast, passSteps);
        allSteps.push(...passSteps);
        current = astToString(ast);
        if (current === prev) break;
    }

    let finalStr = current;
    const stringSteps = applyStringSimplifications(finalStr);
    if (stringSteps.result !== finalStr) {
        allSteps.push(...stringSteps.steps);
        finalStr = stringSteps.result;
    }

    return {
        original: regex,
        simplified: finalStr,
        steps: allSteps
    };
}

function applyStringSimplifications(s) {
    const steps = [];
    let result = s;
    let prev;

    for (let pass = 0; pass < 5; pass++) {
        prev = result;

        let next = result.replace(/\(([^()]+)\)\*\*/, '($1)*');
        if (next !== result) {
            steps.push({ rule: '(R*)* = R*', before: result, after: next });
            result = next;
        }

        next = result.replace(/([a-zA-Z0-9])\*\*/g, '$1*');
        if (next !== result) {
            steps.push({ rule: 'R** = R*', before: result, after: next });
            result = next;
        }

        next = result.replace(/\(ε\|([^()]+)\)\*/g, '($1)*');
        if (next !== result) {
            steps.push({ rule: '(ε|R)* = R*', before: result, after: next });
            result = next;
        }
        next = result.replace(/\(([^()]+)\|ε\)\*/g, '($1)*');
        if (next !== result) {
            steps.push({ rule: '(R|ε)* = R*', before: result, after: next });
            result = next;
        }

        next = result.replace(/\(([a-zA-Z0-9])\)\*/g, '$1*');
        if (next !== result) {
            steps.push({ rule: 'Remove unnecessary parentheses', before: result, after: next });
            result = next;
        }

        next = result.replace(/ε([a-zA-Z0-9(])/g, '$1');
        if (next !== result) {
            steps.push({ rule: 'εR = R', before: result, after: next });
            result = next;
        }
        next = result.replace(/([a-zA-Z0-9)*])ε/g, '$1');
        if (next !== result) {
            steps.push({ rule: 'Rε = R', before: result, after: next });
            result = next;
        }

        if (result === prev) break;
    }

    return { result, steps };
}

function convertToRE() {
    clearMsg('convert-msg');
    document.getElementById('steps-card').style.display = 'none';
    document.getElementById('steps-container').innerHTML = '';
    document.getElementById('result-container').innerHTML = '';

    startState = document.getElementById('start-select').value;
    finalStates = getSelectedFinalStates();

    if (!states.length) return showMsg('convert-msg', 'No states defined. Apply config first.', 'error');
    if (!startState) return showMsg('convert-msg', 'Select a start state.', 'error');
    if (!finalStates.length) return showMsg('convert-msg', 'Select at least one final state.', 'error');

    let warnings = [];
    states.forEach(s => {
        alphabet.forEach(sym => {
            const count = transitions.filter(t => t.from === s && t.symbol === sym).length;
            if (count === 0) warnings.push(`Missing transition: δ(${s}, ${sym})`);
            if (count > 1) return showMsg('convert-msg', `Multiple transitions for δ(${s}, ${sym}). Not a valid DFA.`, 'error');
        });
    });

    if (warnings.length) {
        console.warn('DFA incomplete:', warnings);
    }

    const qs = 'q_s', qf = 'q_f';
    const allStates = [qs, ...states, qf];

    const reTable = {};
    allStates.forEach(a => { reTable[a] = {}; allStates.forEach(b => { reTable[a][b] = '∅'; }); });

    reTable[qs][startState] = 'ε';
    finalStates.forEach(f => { reTable[f][qf] = reUnion(reTable[f][qf], 'ε'); });
    transitions.forEach(t => {
        reTable[t.from][t.to] = reUnion(reTable[t.from][t.to], t.symbol);
    });

    const stepsLog = [];

    stepsLog.push({
        title: 'Initial GNFA Setup',
        body: `Added new start state (${qs}) with ε→${startState}\nAdded new accept state (${qf}) with ε←${finalStates.join(',')}\n\nTransitions:\n` +
            buildTransitionLog(reTable, allStates)
    });

    const toEliminate = [...states];

    toEliminate.forEach(qk => {
        const remaining = allStates.filter(s => s !== qk);

        remaining.forEach(qi => {
            remaining.forEach(qj => {
                const rik = reTable[qi][qk];
                const rkk = reTable[qk][qk];
                const rkj = reTable[qk][qj];
                const rij = reTable[qi][qj];

                if (rik === '∅' || rkj === '∅') return;

                const newPath = reConcat(reConcat(rik, reStar(rkk)), rkj);
                reTable[qi][qj] = reUnion(rij, newPath);
            });
        });

        const idx = allStates.indexOf(qk);
        if (idx !== -1) allStates.splice(idx, 1);

        delete reTable[qk];
        allStates.forEach(s => { delete reTable[s][qk]; });

        stepsLog.push({
            title: `Eliminating state: ${qk}`,
            body: `Using formula: R(i,j) = R(i,j) | R(i,${qk})·R(${qk},${qk})*·R(${qk},j)\n\nRemaining transitions:\n` +
                buildTransitionLog(reTable, allStates)
        });
    });

    const rawRE = reTable[qs][qf] === '∅' ? '∅ (no strings accepted)' : reTable[qs][qf];
    const finalRE = formatTextbook(rawRE);

    document.getElementById('steps-card').style.display = 'block';
    const container = document.getElementById('steps-container');

    stepsLog.forEach((step, i) => {
        const div = document.createElement('div');
        div.className = 'step-card';
        div.style.animationDelay = `${i * 0.12}s`;
        div.innerHTML = `<span class="step-num">${i + 1}</span><span class="step-title">${step.title}</span>
      <div class="step-body">${escapeHtml(step.body)}</div>`;
        if (i === stepsLog.length - 1) div.classList.add('active');
        container.appendChild(div);
    });

    document.getElementById('result-container').innerHTML = `
    <div class="result-box">
      <h3>✨ Final Regular Expression</h3>
      <p style="color:var(--text-dim);font-size:0.85rem">Obtained after eliminating all intermediate states</p>
      <div class="regex-final">${escapeHtml(finalRE)}</div>
    </div>`;

    document.getElementById('steps-card').scrollIntoView({ behavior: 'smooth' });
}

function buildTransitionLog(table, statesList) {
    let lines = [];
    statesList.forEach(a => {
        statesList.forEach(b => {
            if (table[a] && table[a][b] && table[a][b] !== '∅') {
                lines.push(`  ${a} —→ ${b}  :  ${table[a][b]}`);
            }
        });
    });
    return lines.length ? lines.join('\n') : '  (none)';
}

function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function getSelectedFinalStates() {
    const cbs = document.getElementById('final-states-checkboxes').querySelectorAll('input[type="checkbox"]:checked');
    return Array.from(cbs).map(cb => cb.value);
}
function formatTextbook(regex) {
    if (!regex) return '∅';
    return regex.replace(/\|/g, ' + ');
}