/*
  Kento mac baglantisi (surum 1). Macin tamami adresin # sonrasinda;
  tarayici o kismi sunucuya gondermez. Bicimi yazan kod: uygulamada
  lib/data/share/game_link.dart. Orada surum artarsa burasi eskisini de
  cozmeye devam etmeli.
*/
(function (root) {
  'use strict';
  var RULES = ['japanese', 'chinese', 'tromp-taylor'];

  function bytesOf(s) {
    if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new Error('bozuk');
    var raw = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function decode(fragment) {
    var b = bytesOf(fragment), pos = 0;
    function take(w) {
      var v = 0;
      for (var i = 0; i < w; i++, pos++) {
        if ((pos >> 3) >= b.length) throw new Error('kisa');
        v = v * 2 + ((b[pos >> 3] >> (7 - (pos & 7))) & 1);
      }
      return v;
    }
    if (take(4) !== 1) throw new Error('surum');
    var g = { size: take(5), rules: RULES[take(3)] };
    if (g.size < 2) throw new Error('boyut');
    g.komi = (take(12) - 512) / 4;
    g.handicap = take(4);
    g.first = take(1) ? 'W' : 'B';
    var uneven = take(1), nb = take(9), nw = take(9), nm = take(11);
    var all = g.size * g.size, pb = all.toString(2).length;
    function point() {
      var p = take(pb);
      if (p > all) throw new Error('nokta');
      return p;
    }
    var i;
    g.black = []; g.white = []; g.moves = [];
    for (i = 0; i < nb; i++) g.black.push(point());
    for (i = 0; i < nw; i++) g.white.push(point());
    var other = g.first === 'B' ? 'W' : 'B';
    for (i = 0; i < nm; i++) {
      var c = uneven ? (take(1) ? 'W' : 'B') : (i % 2 ? other : g.first);
      g.moves.push([c, point()]);
    }
    var t = new TextDecoder().decode(b.subarray((pos + 7) >> 3)).split('\n');
    g.blackName = t[0] || ''; g.whiteName = t[1] || ''; g.result = t[2] || '';
    return g;
  }

  function neighbours(p, n) {
    var r = [];
    if (p % n) r.push(p - 1);
    if (p % n < n - 1) r.push(p + 1);
    if (p >= n) r.push(p - n);
    if (p < n * n - n) r.push(p + n);
    return r;
  }

  /* Her hamleden sonraki tahta; [0] baslangic. */
  function boards(g) {
    var n = g.size, b = new Array(n * n).fill(''), out = [];
    function drop(start) {
      var group = [start], seen = {}, i = 0;
      seen[start] = 1;
      for (; i < group.length; i++) {
        var ks = neighbours(group[i], n);
        for (var j = 0; j < ks.length; j++) {
          if (!b[ks[j]]) return;
          if (b[ks[j]] === b[start] && !seen[ks[j]]) { seen[ks[j]] = 1; group.push(ks[j]); }
        }
      }
      group.forEach(function (p) { b[p] = ''; });
    }
    g.black.forEach(function (p) { b[p] = 'B'; });
    g.white.forEach(function (p) { b[p] = 'W'; });
    out.push(b.slice());
    g.moves.forEach(function (m) {
      if (m[1] < n * n) {
        b[m[1]] = m[0];
        neighbours(m[1], n).forEach(function (k) { if (b[k] && b[k] !== m[0]) drop(k); });
        drop(m[1]);
      }
      out.push(b.slice());
    });
    return out;
  }

  function sgf(g) {
    var n = g.size;
    function at(p) {
      return p === n * n ? '' : String.fromCharCode(97 + p % n, 97 + Math.floor(p / n));
    }
    function esc(s) { return s.replace(/\\/g, '\\\\').replace(/]/g, '\\]'); }
    var s = '(;GM[1]FF[4]CA[UTF-8]AP[Kento]SZ[' + n + ']KM[' + g.komi + ']RU[' + g.rules + ']';
    if (g.handicap > 1) s += 'HA[' + g.handicap + ']';
    if (g.blackName) s += 'PB[' + esc(g.blackName) + ']';
    if (g.whiteName) s += 'PW[' + esc(g.whiteName) + ']';
    if (g.result) s += 'RE[' + esc(g.result) + ']';
    if (g.black.length) s += 'AB[' + g.black.map(at).join('][') + ']';
    if (g.white.length) s += 'AW[' + g.white.map(at).join('][') + ']';
    if (g.first === 'W') s += 'PL[W]';
    g.moves.forEach(function (m) { s += ';' + m[0] + '[' + at(m[1]) + ']'; });
    return s + ')';
  }

  root.KentoMac = { decode: decode, boards: boards, sgf: sgf };
})(typeof self !== 'undefined' ? self : globalThis);
