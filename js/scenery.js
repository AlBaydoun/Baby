/* Animal Friends — backgrounds.
 * Each scene is plain HTML + inline SVG so it scales on any screen and the
 * horizon always lands at 50% height, exactly where the animals walk. */
(function (global) {
  'use strict';

  function rep(n, fn) {
    var out = '';
    for (var i = 0; i < n; i++) out += fn(i);
    return out;
  }

  var cloud =
    '<svg viewBox="0 0 200 90"><g fill="#ffffff">' +
    '<circle cx="60" cy="52" r="34"/><circle cx="104" cy="40" r="42"/>' +
    '<circle cx="148" cy="56" r="30"/><rect x="52" y="52" width="104" height="34" rx="17"/>' +
    '</g></svg>';

  var sun =
    '<svg viewBox="0 0 120 120">' +
    '<g class="rays">' + rep(12, function (i) {
      return '<rect x="57" y="2" width="6" height="18" rx="3" fill="#ffe066" ' +
        'transform="rotate(' + i * 30 + ' 60 60)"/>';
    }) + '</g>' +
    '<circle cx="60" cy="60" r="34" fill="#ffd83d"/>' +
    '<circle cx="60" cy="60" r="27" fill="#ffe873"/></svg>';

  var barn =
    '<svg viewBox="0 0 200 180">' +
    '<path d="M100 6 L196 56 H4 Z" fill="#8c3b2f"/>' +
    '<rect x="16" y="54" width="168" height="126" fill="#c94f3d"/>' +
    '<rect x="16" y="54" width="168" height="10" fill="#8c3b2f"/>' +
    '<path d="M100 66 L146 66 M100 66 L54 66" stroke="#f3ece0" stroke-width="0"/>' +
    '<rect x="74" y="104" width="52" height="76" rx="4" fill="#f3ece0"/>' +
    '<rect x="82" y="112" width="36" height="68" rx="3" fill="#a4402f"/>' +
    '<path d="M82 112 L118 180 M118 112 L82 180" stroke="#f3ece0" stroke-width="6"/>' +
    '<path d="M100 70 l26 22 h-52 z" fill="#f3ece0"/>' +
    '<rect x="30" y="92" width="30" height="30" rx="4" fill="#f3ece0"/>' +
    '<rect x="140" y="92" width="30" height="30" rx="4" fill="#f3ece0"/>' +
    '<path d="M100 6 v-16 M92 -8 h16" stroke="#6d4c3a" stroke-width="5" stroke-linecap="round"/>' +
    '</svg>';

  var fencePanel =
    '<svg viewBox="0 0 100 70">' +
    '<rect x="4" y="18" width="92" height="9" rx="4" fill="#e6d3b3"/>' +
    '<rect x="4" y="40" width="92" height="9" rx="4" fill="#e6d3b3"/>' +
    '<rect x="10" y="4" width="12" height="66" rx="5" fill="#f2e3c8"/>' +
    '<rect x="78" y="4" width="12" height="66" rx="5" fill="#f2e3c8"/>' +
    '</svg>';

  function tree(trunk, a, b, c) {
    return '<svg viewBox="0 0 160 200">' +
      '<rect x="68" y="96" width="24" height="104" rx="10" fill="' + trunk + '"/>' +
      '<circle cx="80" cy="70" r="52" fill="' + a + '"/>' +
      '<circle cx="42" cy="96" r="34" fill="' + b + '"/>' +
      '<circle cx="118" cy="94" r="36" fill="' + c + '"/></svg>';
  }

  var palm =
    '<svg viewBox="0 0 180 230">' +
    '<path d="M86 230 q-14 -110 8 -150 l18 6 q-16 44 -4 144 z" fill="#8a6239"/>' +
    '<g fill="#2f9e5c">' +
    '<path d="M96 80 q-56 -34 -86 -6 q40 -8 84 16 z"/>' +
    '<path d="M96 80 q56 -34 86 -6 q-40 -8 -84 16 z"/>' +
    '<path d="M96 78 q-30 -56 -74 -56 q34 16 62 62 z"/>' +
    '<path d="M96 78 q30 -56 74 -56 q-34 16 -62 62 z"/>' +
    '<path d="M96 76 q6 -50 -6 -66 q22 20 22 66 z"/></g>' +
    '<circle cx="82" cy="86" r="9" fill="#b8752f"/><circle cx="104" cy="90" r="9" fill="#b8752f"/>' +
    '</svg>';

  var flower =
    '<svg viewBox="0 0 60 70">' +
    '<path d="M30 70 V38" stroke="#4e9e3e" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M30 54 q-14 -2 -16 -12 q14 -2 16 12z" fill="#4e9e3e"/>' +
    rep(6, function (i) {
      var a = (i / 6) * Math.PI * 2;
      return '<circle cx="' + (30 + Math.cos(a) * 13).toFixed(1) + '" cy="' +
        (28 + Math.sin(a) * 13).toFixed(1) + '" r="9" fill="var(--petal)"/>';
    }) +
    '<circle cx="30" cy="28" r="8" fill="#ffd83d"/></svg>';

  var bush =
    '<svg viewBox="0 0 160 90">' +
    '<circle cx="44" cy="52" r="36" fill="#3f9e56"/><circle cx="88" cy="40" r="42" fill="#4bb063"/>' +
    '<circle cx="128" cy="56" r="32" fill="#3f9e56"/>' +
    '<rect x="8" y="56" width="146" height="40" rx="20" fill="#4bb063"/></svg>';

  function vine(len) {
    return '<svg viewBox="0 0 40 ' + len + '">' +
      '<path d="M20 0 q-14 ' + (len / 4) + ' 0 ' + (len / 2) + ' q14 ' + (len / 4) + ' 0 ' + (len / 2) +
      '" stroke="#2f8a4c" stroke-width="6" fill="none"/>' +
      rep(Math.round(len / 60), function (i) {
        var y = 40 + i * 60;
        return '<ellipse cx="' + (i % 2 ? 34 : 6) + '" cy="' + y + '" rx="13" ry="8" fill="#48b06a" ' +
          'transform="rotate(' + (i % 2 ? 20 : -20) + ' ' + (i % 2 ? 34 : 6) + ' ' + y + ')"/>';
      }) + '</svg>';
  }

  var SCENERY = {

    farm:
      '<div class="sky"></div>' +
      '<div class="sun">' + sun + '</div>' +
      '<div class="clouds">' +
        '<div class="cloud c1">' + cloud + '</div>' +
        '<div class="cloud c2">' + cloud + '</div>' +
        '<div class="cloud c3">' + cloud + '</div>' +
      '</div>' +
      '<svg class="hills" viewBox="0 0 1200 200" preserveAspectRatio="none">' +
        '<path d="M0 200 V116 q140 -68 300 -22 q150 44 270 -14 q160 -76 330 -6 q160 62 300 24 V200z" fill="#8fd07a"/>' +
        '<path d="M0 200 V150 q180 -46 340 -6 q190 48 360 2 q180 -48 500 8 V200z" fill="#79c163"/>' +
      '</svg>' +
      '<div class="prop barn">' + barn + '</div>' +
      '<div class="prop farm-tree">' + tree('#8a6239', '#4bb063', '#3f9e56', '#57bd6f') + '</div>' +
      '<div class="ground"></div>' +
      '<div class="fence">' + rep(14, function () { return fencePanel; }) + '</div>' +
      '<div class="flowers">' +
        '<div class="prop flower f1" style="--petal:#ff8ab0">' + flower + '</div>' +
        '<div class="prop flower f2" style="--petal:#ffd83d">' + flower + '</div>' +
        '<div class="prop flower f3" style="--petal:#fff1f6">' + flower + '</div>' +
        '<div class="prop flower f4" style="--petal:#ffa94d">' + flower + '</div>' +
        '<div class="prop flower f5" style="--petal:#c890ff">' + flower + '</div>' +
      '</div>',

    jungle:
      '<div class="sky"></div>' +
      '<div class="sun">' + sun + '</div>' +
      '<div class="clouds">' +
        '<div class="cloud c1">' + cloud + '</div>' +
        '<div class="cloud c3">' + cloud + '</div>' +
      '</div>' +
      '<div class="vines">' +
        '<div class="prop vine v1">' + vine(320) + '</div>' +
        '<div class="prop vine v2">' + vine(220) + '</div>' +
        '<div class="prop vine v3">' + vine(280) + '</div>' +
      '</div>' +
      '<svg class="hills" viewBox="0 0 1200 200" preserveAspectRatio="none">' +
        '<path d="M0 200 V120 q120 -70 260 -26 q160 50 300 -18 q170 -80 340 -4 q150 60 300 20 V200z" fill="#2f9e5c"/>' +
        '<path d="M0 200 V156 q200 -50 380 -6 q200 50 380 0 q160 -40 440 10 V200z" fill="#28874e"/>' +
      '</svg>' +
      '<div class="prop palm p1">' + palm + '</div>' +
      '<div class="prop palm p2">' + palm + '</div>' +
      '<div class="ground"></div>' +
      '<div class="prop bush b1">' + bush + '</div>' +
      '<div class="prop bush b2">' + bush + '</div>' +
      '<div class="prop bush b3">' + bush + '</div>'
  };

  global.SCENERY = SCENERY;
})(window);
