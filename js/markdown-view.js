/* ".md" button: shows the whole page as a Markdown file, generated live from the page's own content */
(function () {
  var btn = document.getElementById('mdBtn'), ov, last;
  if (!btn) return;
  var SKIP = { CANVAS: 1, SVG: 1, BUTTON: 1, SCRIPT: 1, STYLE: 1, NAV: 1, IMG: 1 };
  function skip(e) { return SKIP[e.tagName.toUpperCase()] || e.getAttribute('aria-hidden') === 'true' || /\b(viz|glow|panel|legend|hero-isle|isle-art|dub-l|now|cue-row|hero-cue|cert-img|big|clock)\b/.test(e.className || ''); }
  function clean(s) { return s.replace(/\s+/g, ' ').replace(/([a-z]\.)([A-Z])/g, '$1 $2').replace(/\s*[↗↓→]\s*$/, '').replace(/ — /g, ' – ').trim(); }
  function inline(n) {
    var o = '';
    n.childNodes.forEach(function (c) {
      if (c.nodeType === 3) o += c.textContent.replace(/\s+/g, ' ');
      else if (c.nodeType === 1 && !skip(c)) {
        var t = c.tagName;
        if (t === 'BR') o += ' ';
        else if (t === 'A') { var h = c.getAttribute('href') || ''; h = h.charAt(0) === '#' ? h : (h.indexOf('mailto:') === 0 ? h.split('?')[0] : c.href); o += '[' + clean(inline(c)) + '](' + h + ')'; }
        else o += inline(c);
      }
    });
    return o;
  }
  function uniq(a) { return a.filter(function (x, i) { return x && a.indexOf(x) === i; }); }
  function walk(e, L) {
    if (skip(e)) return;
    var t = e.tagName, x, cl = e.classList;
    if (t === 'H1') L.push('# ' + clean(inline(e)), '');
    else if (t === 'H2') L.push('## ' + clean(inline(e)), '');
    else if (t === 'H3') L.push('### ' + clean(inline(e)), '');
    else if (t === 'P') { if (cl.contains('label')) return; x = clean(inline(e)); if (!x) return; L.push(x, ''); }
    else if (t === 'UL') {
      if (cl.contains('tags')) L.push('Tech: ' + [].map.call(e.children, function (l) { return clean(l.textContent); }).join(', '), '');
      else { uniq([].map.call(e.children, function (l) { return clean(inline(l)); })).forEach(function (l) { L.push('- ' + l); }); L.push(''); }
    }
    else if (t === 'DL') { var k = ''; [].forEach.call(e.children, function (c) { if (c.tagName === 'DT') k = clean(inline(c)); else L.push('- ' + k + ': ' + clean(inline(c))); }); L.push(''); }
    else if (cl.contains('plinks')) { L.push('Links: ' + [].map.call(e.querySelectorAll('a'), function (a) { return clean(inline({ childNodes: [a] })); }).join(', '), ''); }
    else if (cl.contains('cta')) { [].forEach.call(e.querySelectorAll('a'), function (a) { var s = clean(inline({ childNodes: [a] })); if (!/^\[View projects/.test(s)) L.push('- ' + s); }); L.push(''); }
    else if (t === 'A') L.push(clean(inline({ childNodes: [e] })), '');
    else if (t === 'SUMMARY') return;
    else if (!e.children.length) { x = clean(e.textContent); if (x) L.push(x, ''); }
    else [].forEach.call(e.children, function (c) { walk(c, L); });
  }
  function build() {
    var L = [];
    [].forEach.call(document.querySelectorAll('main > section'), function (s) { walk(s, L); });
    var f = document.querySelector('footer .wrap > span:last-child'); if (f) L.push('Languages: ' + clean(f.textContent).replace(/ · /g, ', '), '');
    return L.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function render(src) {
    return src.split('\n').map(function (l) {
      var h = esc(l).replace(/\[([^\]]*)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">[$1]($2)</a>').replace(/\*\*([^*]+)\*\*/g, '<b>**$1**</b>');
      if (/^#/.test(l)) h = '<span class="md-h">' + h + '</span>'; else if (/^(---|<!--)/.test(l)) h = '<span class="md-m">' + h + '</span>';
      return '<div class="md-line"><span>' + (h || '&nbsp;') + '</span></div>';
    }).join('');
  }
  function close() { ov.classList.remove('open'); document.documentElement.style.overflow = ''; if (last) last.focus(); }
  function open() {
    var src = build();
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'md'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'This page as a Markdown file');
      ov.innerHTML = '<div class="md-bar"><span>README.md</span><span class="sp"></span><button type="button" class="btn" data-copy>Copy</button><button type="button" class="btn" data-close>← Back to site</button></div><div class="md-body"></div>';
      document.body.appendChild(ov);
      ov.querySelector('[data-close]').addEventListener('click', close);
      ov.querySelector('[data-copy]').addEventListener('click', function (e) { var b = e.currentTarget; if (navigator.clipboard) navigator.clipboard.writeText(ov.dataset.src).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1500); }); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.classList.contains('open')) close(); });
    }
    ov.dataset.src = src; ov.querySelector('.md-body').innerHTML = render(src);
    last = document.activeElement; ov.classList.add('open'); ov.scrollTop = 0; document.documentElement.style.overflow = 'hidden'; ov.querySelector('[data-close]').focus();
  }
  btn.addEventListener('click', open);
})();
