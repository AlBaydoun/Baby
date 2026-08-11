/* Animal Friends — the cast.
 * Every animal is drawn as inline SVG on a 220 x 180 stage, facing right,
 * with its feet resting on y = 168. Parts carry class names (.leg-a, .leg-b,
 * .head, .tail, .wing, .seg) that styles.css animates into a walk, a hop,
 * a flap or a slither. */
(function (global) {
  'use strict';

  /* ---- little drawing helpers ---------------------------------------- */

  function eye(x, y, r) {
    return '<g class="eye">' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#33291f"/>' +
      '<circle cx="' + (x + r * 0.34) + '" cy="' + (y - r * 0.4) + '" r="' + (r * 0.34) +
      '" fill="#fff"/></g>';
  }

  function wideEye(x, y, r, pr) {
    return '<g class="eye">' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fffdf7"/>' +
      '<circle cx="' + (x + r * 0.14) + '" cy="' + y + '" r="' + (pr || r * 0.52) + '" fill="#33291f"/>' +
      '<circle cx="' + (x + r * 0.42) + '" cy="' + (y - r * 0.36) + '" r="' + (r * 0.24) +
      '" fill="#fff"/></g>';
  }

  function leg(x, top, w, h, fill, cls, hoof) {
    var s = '<g class="leg ' + cls + '" style="transform-origin:' + (x + w / 2) + 'px ' + top + 'px">' +
      '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + h + '" rx="' + (w / 2) +
      '" fill="' + fill + '"/>';
    if (hoof) {
      s += '<rect x="' + (x - 1) + '" y="' + (top + h - 11) + '" width="' + (w + 2) +
        '" height="11" rx="4.5" fill="' + hoof + '"/>';
    }
    return s + '</g>';
  }

  function smile(x, y, w, color, sw) {
    return '<path d="M' + (x - w) + ' ' + y + ' q' + w + ' ' + (w * 0.75) + ' ' + (w * 2) + ' 0" ' +
      'stroke="' + (color || '#33291f') + '" stroke-width="' + (sw || 3) +
      '" fill="none" stroke-linecap="round"/>';
  }

  function rig(inner) {
    return '<g class="rig" style="transform-origin:110px 168px">' + inner + '</g>';
  }

  /* ---- the animals ---------------------------------------------------- */

  var ART = {

    cow: function () {
      var W = '#fbf8f4', D = '#ece5db', S = '#4b433c', P = '#ffb0bb';
      return rig(
        leg(72, 122, 18, 46, D, 'leg-b', '#5c5149') +
        leg(120, 122, 18, 46, D, 'leg-a', '#5c5149') +
        '<path class="tail" style="transform-origin:52px 88px" d="M52 88 C32 100 28 126 38 144" ' +
          'stroke="' + D + '" stroke-width="8" fill="none" stroke-linecap="round"/>' +
        '<circle cx="37" cy="147" r="10" fill="' + S + '"/>' +
        '<ellipse cx="102" cy="104" rx="60" ry="41" fill="' + W + '"/>' +
        '<ellipse cx="78" cy="116" rx="21" ry="15" fill="' + S + '"/>' +
        '<ellipse cx="124" cy="84" rx="16" ry="11" fill="' + S + '"/>' +
        '<ellipse cx="60" cy="88" rx="11" ry="8" fill="' + S + '"/>' +
        leg(86, 124, 18, 44, W, 'leg-a', '#5c5149') +
        leg(134, 124, 18, 44, W, 'leg-b', '#5c5149') +
        '<g class="head" style="transform-origin:150px 100px">' +
          '<ellipse cx="139" cy="55" rx="9" ry="15" fill="' + D + '" transform="rotate(-28 139 55)"/>' +
          '<ellipse cx="196" cy="52" rx="9" ry="15" fill="' + D + '" transform="rotate(24 196 52)"/>' +
          '<path d="M150 40 q-4 -13 6 -16 q-6 8 0 15" fill="#e8d6a8"/>' +
          '<path d="M186 38 q4 -13 -6 -16 q6 8 0 15" fill="#e8d6a8"/>' +
          '<ellipse cx="168" cy="72" rx="35" ry="32" fill="' + W + '"/>' +
          '<ellipse cx="153" cy="52" rx="13" ry="10" fill="' + S + '" transform="rotate(-20 153 52)"/>' +
          '<ellipse cx="184" cy="94" rx="25" ry="19" fill="' + P + '"/>' +
          '<ellipse cx="177" cy="90" rx="3.6" ry="2.8" fill="#dd8894"/>' +
          '<ellipse cx="192" cy="90" rx="3.6" ry="2.8" fill="#dd8894"/>' +
          smile(184, 100, 8, '#dd8894', 2.6) +
          eye(160, 62, 6) + eye(186, 60, 6) +
        '</g>'
      );
    },

    sheep: function () {
      var wool = '#fdf7ee', shade = '#eee5d8', face = '#5b5560';
      var fluff = '';
      for (var i = 0; i < 13; i++) {
        var a = (i / 13) * Math.PI * 2;
        fluff += '<circle cx="' + (100 + Math.cos(a) * 44).toFixed(1) + '" cy="' +
          (100 + Math.sin(a) * 30).toFixed(1) + '" r="21" fill="' + (i % 2 ? wool : shade) + '"/>';
      }
      return rig(
        leg(76, 126, 13, 42, face, 'leg-b') +
        leg(116, 126, 13, 42, face, 'leg-a') +
        '<path class="tail" style="transform-origin:52px 96px" d="M52 96 q-14 6 -12 20" ' +
          'stroke="' + wool + '" stroke-width="13" fill="none" stroke-linecap="round"/>' +
        fluff +
        '<ellipse cx="100" cy="100" rx="48" ry="34" fill="' + wool + '"/>' +
        leg(88, 128, 13, 40, face, 'leg-a') +
        leg(128, 128, 13, 40, face, 'leg-b') +
        '<g class="head" style="transform-origin:150px 96px">' +
          '<ellipse cx="141" cy="70" rx="15" ry="10" fill="' + face + '" transform="rotate(-18 141 70)"/>' +
          '<ellipse cx="193" cy="66" rx="15" ry="10" fill="#6b6570" transform="rotate(16 193 66)"/>' +
          '<circle cx="166" cy="62" r="26" fill="' + wool + '"/>' +
          '<ellipse cx="172" cy="76" rx="24" ry="24" fill="' + face + '"/>' +
          '<ellipse cx="180" cy="88" rx="12" ry="9" fill="#6f6875"/>' +
          '<ellipse cx="177" cy="85" rx="2.6" ry="2" fill="#3d3944"/>' +
          '<ellipse cx="186" cy="85" rx="2.6" ry="2" fill="#3d3944"/>' +
          eye(165, 70, 5.5) + eye(186, 68, 5.5) +
        '</g>'
      );
    },

    pig: function () {
      var P = '#f6a3b6', D = '#e88aa1', S = '#ffc3d1';
      return rig(
        leg(78, 128, 17, 40, D, 'leg-b', '#c9738a') +
        leg(118, 128, 17, 40, D, 'leg-a', '#c9738a') +
        '<path class="tail" style="transform-origin:50px 96px" d="M50 96 q-16 -4 -14 8 q2 10 12 6" ' +
          'stroke="' + P + '" stroke-width="7" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="100" cy="106" rx="56" ry="40" fill="' + P + '"/>' +
        '<ellipse cx="96" cy="118" rx="40" ry="24" fill="' + S + '" opacity=".55"/>' +
        leg(90, 130, 17, 38, P, 'leg-a', '#c9738a') +
        leg(130, 130, 17, 38, P, 'leg-b', '#c9738a') +
        '<g class="head" style="transform-origin:148px 104px">' +
          '<path d="M144 46 q-12 -18 6 -20 q10 4 10 18 z" fill="' + D + '"/>' +
          '<path d="M192 44 q12 -18 -6 -20 q-10 4 -10 18 z" fill="' + D + '"/>' +
          '<ellipse cx="167" cy="78" rx="36" ry="33" fill="' + P + '"/>' +
          '<ellipse cx="193" cy="92" rx="18" ry="15" fill="' + S + '"/>' +
          '<ellipse cx="188" cy="90" rx="3.4" ry="4.4" fill="#d4788e"/>' +
          '<ellipse cx="199" cy="90" rx="3.4" ry="4.4" fill="#d4788e"/>' +
          eye(160, 68, 6) + eye(184, 66, 6) +
          smile(168, 100, 7, '#d4788e', 2.6) +
        '</g>'
      );
    },

    horse: function () {
      var B = '#c98a4b', D = '#b3763b', M = '#5f3d21';
      return rig(
        leg(74, 108, 15, 60, D, 'leg-b', '#463020') +
        leg(122, 108, 15, 60, D, 'leg-a', '#463020') +
        '<path class="tail" style="transform-origin:54px 86px" d="M54 86 C34 96 26 126 34 152" ' +
          'stroke="' + M + '" stroke-width="15" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="100" cy="94" rx="55" ry="35" fill="' + B + '"/>' +
        leg(88, 110, 15, 58, B, 'leg-a', '#463020') +
        leg(132, 110, 15, 58, B, 'leg-b', '#463020') +
        '<g class="head" style="transform-origin:140px 96px">' +
          '<path d="M132 92 L150 34 q6 -14 22 -10 q12 4 8 18 L168 96 z" fill="' + B + '"/>' +
          '<path d="M150 34 q10 -12 24 -6 q10 5 6 20 q-10 -12 -30 -14 z" fill="' + M + '"/>' +
          '<path d="M138 84 q-14 -34 6 -46 q14 20 10 48 z" fill="' + M + '"/>' +
          '<path d="M163 20 q2 -16 12 -14 q4 8 -2 18 z" fill="' + B + '"/>' +
          '<ellipse cx="184" cy="40" rx="22" ry="18" fill="' + B + '" transform="rotate(18 184 40)"/>' +
          '<ellipse cx="196" cy="48" rx="12" ry="10" fill="' + D + '" transform="rotate(18 196 48)"/>' +
          '<ellipse cx="196" cy="45" rx="2.8" ry="3.6" fill="#4a3320"/>' +
          eye(178, 32, 5.5) +
        '</g>'
      );
    },

    dog: function () {
      var B = '#e0a45a', D = '#c98c46', C = '#fbe9cf';
      return rig(
        leg(76, 124, 16, 44, D, 'leg-b') +
        leg(114, 124, 16, 44, D, 'leg-a') +
        '<path class="tail" style="transform-origin:56px 96px" d="M56 96 q-18 -10 -14 -30" ' +
          'stroke="' + B + '" stroke-width="12" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="98" cy="108" rx="52" ry="36" fill="' + B + '"/>' +
        '<ellipse cx="94" cy="122" rx="34" ry="20" fill="' + C + '" opacity=".8"/>' +
        leg(88, 126, 16, 42, B, 'leg-a') +
        leg(126, 126, 16, 42, B, 'leg-b') +
        '<g class="head" style="transform-origin:146px 108px">' +
          '<ellipse class="ear" style="transform-origin:146px 56px" cx="140" cy="76" rx="12" ry="26" ' +
            'fill="' + D + '" transform="rotate(-10 140 76)"/>' +
          '<ellipse cx="164" cy="72" rx="34" ry="31" fill="' + B + '"/>' +
          '<ellipse class="ear" style="transform-origin:190px 54px" cx="196" cy="72" rx="12" ry="26" ' +
            'fill="' + D + '" transform="rotate(12 196 72)"/>' +
          '<ellipse cx="182" cy="92" rx="24" ry="18" fill="' + C + '"/>' +
          '<ellipse cx="190" cy="83" rx="8" ry="6.5" fill="#3a2b1e"/>' +
          '<path d="M190 90 v6" stroke="#3a2b1e" stroke-width="2.6" stroke-linecap="round"/>' +
          '<path d="M182 96 q8 8 16 0" stroke="#3a2b1e" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
          '<path d="M186 100 q6 2 6 12 q-8 0 -8 -10 z" fill="#f4879a"/>' +
          eye(160, 62, 6) + eye(182, 60, 6) +
        '</g>'
      );
    },

    cat: function () {
      var B = '#9dabb8', D = '#8695a4', C = '#e9eff4';
      return rig(
        leg(80, 132, 14, 36, D, 'leg-b') +
        leg(112, 132, 14, 36, D, 'leg-a') +
        '<path class="tail" style="transform-origin:56px 108px" d="M56 108 C26 108 22 74 40 62" ' +
          'stroke="' + B + '" stroke-width="11" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="98" cy="116" rx="50" ry="32" fill="' + B + '"/>' +
        '<path d="M78 90 h14 M98 88 h14 M118 90 h12" stroke="' + D + '" stroke-width="5" stroke-linecap="round"/>' +
        '<ellipse cx="96" cy="128" rx="32" ry="16" fill="' + C + '" opacity=".8"/>' +
        leg(90, 134, 14, 34, B, 'leg-a') +
        leg(122, 134, 14, 34, B, 'leg-b') +
        '<g class="head" style="transform-origin:150px 112px">' +
          '<path d="M140 54 l-4 -28 l24 14 z" fill="' + B + '"/>' +
          '<path d="M141 51 l-2 -18 l14 9 z" fill="#f0a9b6"/>' +
          '<path d="M190 52 l10 -26 l-22 10 z" fill="' + B + '"/>' +
          '<path d="M189 50 l6 -17 l-13 7 z" fill="#f0a9b6"/>' +
          '<ellipse cx="165" cy="76" rx="33" ry="29" fill="' + B + '"/>' +
          '<ellipse cx="176" cy="90" rx="19" ry="13" fill="' + C + '"/>' +
          '<path d="M178 84 l-6 5 h12 z" fill="#f0879a"/>' +
          '<path d="M178 90 v4 M172 96 q6 4 12 0" stroke="#5a6672" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
          '<path d="M186 88 h20 M186 94 h18" stroke="#dfe7ee" stroke-width="2" stroke-linecap="round"/>' +
          wideEye(157, 68, 8, 4) + wideEye(181, 66, 8, 4) +
        '</g>'
      );
    },

    duck: function () {
      var B = '#ffdf6e', D = '#f2cd52', O = '#ff9f2e';
      return rig(
        '<g class="leg leg-b" style="transform-origin:92px 138px">' +
          '<rect x="89" y="138" width="7" height="20" fill="' + O + '"/>' +
          '<path d="M78 158 h28 l-6 8 h-16 z" fill="#ef8a1c"/></g>' +
        '<g class="leg leg-a" style="transform-origin:120px 138px">' +
          '<rect x="117" y="138" width="7" height="20" fill="' + O + '"/>' +
          '<path d="M106 158 h28 l-6 8 h-16 z" fill="#ef8a1c"/></g>' +
        '<path class="tail" style="transform-origin:58px 104px" d="M58 104 q-22 -6 -26 -20 q22 2 30 10 z" fill="' + D + '"/>' +
        '<ellipse cx="98" cy="112" rx="52" ry="34" fill="' + B + '"/>' +
        '<path class="wing" style="transform-origin:96px 98px" ' +
          'd="M72 98 q28 -14 52 4 q-16 22 -44 14 q-10 -8 -8 -18 z" fill="' + D + '"/>' +
        '<g class="head" style="transform-origin:150px 108px">' +
          '<path d="M142 112 q-6 -34 12 -48" stroke="' + B + '" stroke-width="26" fill="none" stroke-linecap="round"/>' +
          '<circle cx="168" cy="56" r="27" fill="' + B + '"/>' +
          '<path d="M186 52 q26 -2 28 8 q-2 12 -28 10 q-8 -8 0 -18 z" fill="' + O + '"/>' +
          '<path d="M190 62 q14 3 22 1" stroke="#e07f14" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
          '<circle cx="192" cy="55" r="2" fill="#d3760f"/>' +
          wideEye(176, 46, 7.5, 4) +
        '</g>'
      );
    },

    hen: function () {
      var B = '#d2603a', D = '#b94f2d', C = '#f7e2cf', R = '#e33c3c', O = '#f5b023';
      return rig(
        '<g class="leg leg-b" style="transform-origin:94px 136px">' +
          '<rect x="91" y="136" width="6" height="24" fill="' + O + '"/>' +
          '<path d="M82 160 h20 M94 160 v6" stroke="' + O + '" stroke-width="5" stroke-linecap="round"/></g>' +
        '<g class="leg leg-a" style="transform-origin:120px 136px">' +
          '<rect x="117" y="136" width="6" height="24" fill="' + O + '"/>' +
          '<path d="M108 160 h20 M120 160 v6" stroke="' + O + '" stroke-width="5" stroke-linecap="round"/></g>' +
        '<path class="tail" style="transform-origin:60px 108px" ' +
          'd="M60 108 q-26 -20 -22 -46 q16 12 22 22 q0 -18 10 -26 q8 20 4 40 z" fill="' + D + '"/>' +
        '<ellipse cx="100" cy="108" rx="50" ry="36" fill="' + B + '"/>' +
        '<path class="wing" style="transform-origin:98px 96px" ' +
          'd="M74 96 q28 -16 52 2 q-14 26 -44 16 q-10 -8 -8 -18 z" fill="' + C + '"/>' +
        '<g class="head" style="transform-origin:148px 104px">' +
          '<path d="M144 108 q-8 -32 10 -46" stroke="' + B + '" stroke-width="24" fill="none" stroke-linecap="round"/>' +
          '<circle cx="166" cy="58" r="25" fill="' + B + '"/>' +
          '<path d="M152 36 q4 -14 12 -6 q4 -14 12 -4 q4 -12 12 0 q-14 6 -36 10 z" fill="' + R + '"/>' +
          '<path d="M188 58 l24 8 l-24 8 z" fill="' + O + '"/>' +
          '<path d="M182 74 q10 2 8 14 q-10 2 -12 -8 z" fill="' + R + '"/>' +
          wideEye(176, 50, 7, 3.6) +
        '</g>'
      );
    },

    lion: function () {
      var B = '#f0a94b', D = '#dd9436', M = '#cf7326', C = '#ffe2b4';
      var mane = '';
      for (var i = 0; i < 12; i++) {
        var a = (i / 12) * Math.PI * 2;
        mane += '<circle cx="' + (166 + Math.cos(a) * 36).toFixed(1) + '" cy="' +
          (72 + Math.sin(a) * 36).toFixed(1) + '" r="17" fill="' + (i % 2 ? M : '#c26a1f') + '"/>';
      }
      return rig(
        leg(74, 124, 17, 44, D, 'leg-b') +
        leg(116, 124, 17, 44, D, 'leg-a') +
        '<path class="tail" style="transform-origin:54px 100px" d="M54 100 C26 100 24 68 42 58" ' +
          'stroke="' + B + '" stroke-width="9" fill="none" stroke-linecap="round"/>' +
        '<circle cx="44" cy="54" r="11" fill="' + M + '"/>' +
        '<ellipse cx="98" cy="110" rx="54" ry="36" fill="' + B + '"/>' +
        '<ellipse cx="94" cy="124" rx="34" ry="18" fill="' + C + '" opacity=".7"/>' +
        leg(88, 126, 17, 42, B, 'leg-a') +
        leg(128, 126, 17, 42, B, 'leg-b') +
        '<g class="head" style="transform-origin:150px 106px">' +
          mane +
          '<circle cx="166" cy="72" r="32" fill="' + B + '"/>' +
          '<circle cx="148" cy="46" r="9" fill="' + D + '"/>' +
          '<circle cx="186" cy="44" r="9" fill="' + D + '"/>' +
          '<ellipse cx="172" cy="88" rx="22" ry="16" fill="' + C + '"/>' +
          '<path d="M172 80 l-7 6 h14 z" fill="#8c4a1a"/>' +
          '<path d="M172 86 v5 M164 94 q8 6 16 0" stroke="#8c4a1a" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
          eye(158, 66, 6) + eye(182, 64, 6) +
        '</g>'
      );
    },

    elephant: function () {
      var B = '#a8b7c8', D = '#93a3b6', P = '#e6b7bd';
      return rig(
        leg(62, 112, 26, 56, D, 'leg-b', '#7f8fa3') +
        leg(106, 112, 26, 56, D, 'leg-a', '#7f8fa3') +
        '<path class="tail" style="transform-origin:40px 90px" d="M40 90 q-16 12 -13 32" ' +
          'stroke="' + D + '" stroke-width="6" fill="none" stroke-linecap="round"/>' +
        '<circle cx="27" cy="124" r="6" fill="' + D + '"/>' +
        '<ellipse cx="92" cy="94" rx="60" ry="46" fill="' + B + '"/>' +
        leg(76, 114, 26, 54, B, 'leg-a', '#7f8fa3') +
        leg(120, 114, 26, 54, B, 'leg-b', '#7f8fa3') +
        '<g class="head" style="transform-origin:150px 96px">' +
          '<ellipse cx="166" cy="74" rx="42" ry="41" fill="' + B + '"/>' +
          '<path class="trunk" style="transform-origin:184px 96px" ' +
            'd="M180 92 q28 8 28 38 q0 26 -16 36 q-11 6 -17 -3 q-4 -9 6 -13 q11 -6 11 -22 q0 -18 -20 -22 z" ' +
            'fill="' + B + '"/>' +
          '<path d="M176 106 q-2 16 -14 22 q14 -2 18 -20 z" fill="#f7f3ea"/>' +
          '<ellipse class="ear" style="transform-origin:150px 46px" cx="138" cy="74" rx="26" ry="36" fill="' + D + '"/>' +
          '<ellipse cx="140" cy="76" rx="15" ry="23" fill="' + P + '" opacity=".5"/>' +
          eye(172, 62, 6.5) + eye(196, 60, 6.5) +
        '</g>'
      );
    },

    monkey: function () {
      var B = '#a3714a', D = '#8d5f3c', F = '#e7c096';
      return rig(
        leg(80, 126, 16, 42, D, 'leg-b') +
        leg(114, 126, 16, 42, D, 'leg-a') +
        '<path class="tail" style="transform-origin:58px 108px" d="M58 108 C22 112 20 62 52 56" ' +
          'stroke="' + B + '" stroke-width="9" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="98" cy="112" rx="44" ry="34" fill="' + B + '"/>' +
        '<ellipse cx="98" cy="120" rx="28" ry="22" fill="' + F + '"/>' +
        '<path class="arm" style="transform-origin:120px 96px" d="M120 96 q26 10 22 40" ' +
          'stroke="' + B + '" stroke-width="14" fill="none" stroke-linecap="round"/>' +
        leg(88, 128, 16, 40, B, 'leg-a') +
        leg(120, 128, 16, 40, B, 'leg-b') +
        '<g class="head" style="transform-origin:150px 106px">' +
          '<circle cx="136" cy="66" r="15" fill="' + B + '"/>' +
          '<circle cx="136" cy="66" r="9" fill="' + F + '"/>' +
          '<circle cx="196" cy="62" r="15" fill="' + B + '"/>' +
          '<circle cx="196" cy="62" r="9" fill="' + F + '"/>' +
          '<circle cx="166" cy="64" r="31" fill="' + B + '"/>' +
          '<ellipse cx="170" cy="72" rx="25" ry="23" fill="' + F + '"/>' +
          '<ellipse cx="164" cy="82" rx="2.6" ry="2" fill="#6b4326"/>' +
          '<ellipse cx="176" cy="81" rx="2.6" ry="2" fill="#6b4326"/>' +
          smile(170, 86, 9, '#6b4326', 2.6) +
          eye(160, 66, 6) + eye(181, 64, 6) +
        '</g>'
      );
    },

    frog: function () {
      var B = '#6fc25a', D = '#5aa848', C = '#d5eda0';
      return rig(
        '<path class="leg leg-b" style="transform-origin:74px 128px" ' +
          'd="M74 120 q-24 6 -26 28 q0 12 12 12 q10 0 8 -10 q-2 -12 14 -14 z" fill="' + D + '"/>' +
        '<path class="leg leg-a" style="transform-origin:146px 128px" ' +
          'd="M146 120 q24 6 26 28 q0 12 -12 12 q-10 0 -8 -10 q2 -12 -14 -14 z" fill="' + D + '"/>' +
        '<ellipse cx="110" cy="118" rx="62" ry="44" fill="' + B + '"/>' +
        '<ellipse cx="110" cy="132" rx="42" ry="28" fill="' + C + '"/>' +
        '<circle cx="76" cy="82" r="20" fill="' + B + '"/>' +
        '<circle cx="144" cy="82" r="20" fill="' + B + '"/>' +
        wideEye(76, 80, 14, 7) + wideEye(144, 80, 14, 7) +
        smile(110, 116, 22, '#3f7d33', 4) +
        '<ellipse cx="86" cy="126" rx="8" ry="5" fill="#f6a6b6" opacity=".7"/>' +
        '<ellipse cx="136" cy="126" rx="8" ry="5" fill="#f6a6b6" opacity=".7"/>' +
        '<path d="M52 154 q-10 10 4 12 q14 2 18 -8" fill="' + D + '"/>' +
        '<path d="M168 154 q10 10 -4 12 q-14 2 -18 -8" fill="' + D + '"/>'
      );
    },

    snake: function () {
      var segs = '';
      for (var i = 0; i < 9; i++) {
        var x = 34 + i * 17;
        var r = 19 - i * 1.2;
        segs += '<ellipse class="seg" style="--i:' + i + ';transform-origin:' + x + 'px 142px" cx="' +
          x + '" cy="142" rx="' + r.toFixed(1) + '" ry="' + (r * 0.92).toFixed(1) + '" fill="' +
          (i % 2 ? '#61b04a' : '#7cc45f') + '"/>';
      }
      return rig(
        segs +
        '<g class="head" style="transform-origin:190px 130px">' +
          '<path d="M186 142 q6 -46 -14 -60" stroke="#7cc45f" stroke-width="26" fill="none" stroke-linecap="round"/>' +
          '<ellipse cx="172" cy="72" rx="30" ry="24" fill="#84cd66"/>' +
          '<ellipse cx="182" cy="84" rx="18" ry="11" fill="#a8dd8c"/>' +
          '<path class="tongue" style="transform-origin:196px 84px" ' +
            'd="M194 84 h16 M210 84 l6 -5 M210 84 l6 5" stroke="#f0526b" stroke-width="3" ' +
            'fill="none" stroke-linecap="round"/>' +
          wideEye(166, 64, 8.5, 4) + wideEye(188, 63, 8.5, 4) +
        '</g>'
      );
    },

    parrot: function () {
      var R = '#ef4b4b', B = '#3d8ef0', Y = '#ffd23f', G = '#3fbf6f';
      return rig(
        '<g class="leg leg-a" style="transform-origin:104px 140px">' +
          '<rect x="101" y="140" width="6" height="18" fill="#c9852c"/>' +
          '<path d="M94 158 h18" stroke="#c9852c" stroke-width="5" stroke-linecap="round"/></g>' +
        '<g class="leg leg-b" style="transform-origin:124px 140px">' +
          '<rect x="121" y="140" width="6" height="18" fill="#c9852c"/>' +
          '<path d="M114 158 h18" stroke="#c9852c" stroke-width="5" stroke-linecap="round"/></g>' +
        '<path class="tail" style="transform-origin:74px 116px" ' +
          'd="M74 112 q-40 6 -58 30 q34 6 62 -12 z" fill="' + B + '"/>' +
        '<path d="M70 118 q-32 8 -46 26 q26 2 48 -12 z" fill="' + G + '"/>' +
        '<ellipse cx="112" cy="106" rx="46" ry="38" fill="' + R + '"/>' +
        '<ellipse cx="118" cy="118" rx="28" ry="22" fill="' + Y + '"/>' +
        '<path class="wing" style="transform-origin:104px 88px" ' +
          'd="M104 88 q-6 40 20 54 q26 -12 22 -46 q-20 -14 -42 -8 z" fill="' + B + '"/>' +
        '<path class="wing" style="transform-origin:104px 88px" ' +
          'd="M110 96 q-2 30 16 42 q18 -10 16 -34 q-14 -12 -32 -8 z" fill="' + G + '"/>' +
        '<g class="head" style="transform-origin:150px 92px">' +
          '<path d="M150 40 q10 -22 22 -16 q-4 10 -8 18 z" fill="' + Y + '"/>' +
          '<circle cx="164" cy="62" r="28" fill="' + R + '"/>' +
          '<circle cx="176" cy="66" r="16" fill="#fff" opacity=".85"/>' +
          '<path d="M186 54 q22 4 20 20 q-2 16 -20 14 q6 -4 8 -16 q2 -12 -8 -18 z" fill="#3a3f4a"/>' +
          '<path d="M188 70 q14 0 16 8 q-8 8 -18 2 z" fill="#2c313a"/>' +
          wideEye(174, 56, 8, 4) +
        '</g>'
      );
    },

    owl: function () {
      var B = '#a98a62', D = '#8f7350', C = '#f3e3c8';
      return rig(
        '<g class="leg leg-a" style="transform-origin:96px 146px">' +
          '<path d="M88 160 h18 M96 146 v14" stroke="#e5a83c" stroke-width="6" stroke-linecap="round"/></g>' +
        '<g class="leg leg-b" style="transform-origin:126px 146px">' +
          '<path d="M118 160 h18 M126 146 v14" stroke="#e5a83c" stroke-width="6" stroke-linecap="round"/></g>' +
        '<ellipse cx="110" cy="104" rx="54" ry="50" fill="' + B + '"/>' +
        '<ellipse cx="110" cy="116" rx="36" ry="36" fill="' + C + '"/>' +
        '<path d="M84 120 q10 6 20 0 M84 134 q10 6 20 0 M116 120 q10 6 20 0 M116 134 q10 6 20 0" ' +
          'stroke="' + D + '" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".6"/>' +
        '<path class="wing" style="transform-origin:62px 76px" ' +
          'd="M62 76 q-16 34 4 62 q18 -6 20 -34 q2 -22 -24 -28 z" fill="' + D + '"/>' +
        '<path class="wing" style="transform-origin:158px 76px" ' +
          'd="M158 76 q16 34 -4 62 q-18 -6 -20 -34 q-2 -22 24 -28 z" fill="' + D + '"/>' +
        '<g class="head" style="transform-origin:110px 90px">' +
          '<path d="M72 50 q0 -22 18 -20 q10 8 8 24 z" fill="' + B + '"/>' +
          '<path d="M148 50 q0 -22 -18 -20 q-10 8 -8 24 z" fill="' + B + '"/>' +
          '<ellipse cx="110" cy="62" rx="48" ry="42" fill="' + B + '"/>' +
          '<circle cx="90" cy="60" r="20" fill="' + C + '"/>' +
          '<circle cx="130" cy="60" r="20" fill="' + C + '"/>' +
          wideEye(90, 60, 15, 8) + wideEye(130, 60, 15, 8) +
          '<path d="M110 70 l-9 12 h18 z" fill="#e5a83c"/>' +
        '</g>'
      );
    }
  };

  /* ---- cast list ------------------------------------------------------
   * size  : relative scale on screen
   * speed : pixels per second of wandering
   * gait  : css movement style      cel : celebration when tapped        */

  var SCENES = {
    farm: {
      label: 'Farm',
      icon: '🚜',
      cast: [
        { id: 'cow',   name: 'Cow',   art: 'cow',   sound: 'cow',   gait: 'walk',   cel: 'jump',   size: 1.18, speed: 24, lane: 'ground' },
        { id: 'sheep', name: 'Sheep', art: 'sheep', sound: 'sheep', gait: 'bounce', cel: 'hop',    size: 1.0,  speed: 26, lane: 'ground' },
        { id: 'pig',   name: 'Pig',   art: 'pig',   sound: 'pig',   gait: 'trot',   cel: 'wiggle', size: 0.98, speed: 30, lane: 'ground' },
        { id: 'horse', name: 'Horse', art: 'horse', sound: 'horse', gait: 'gallop', cel: 'rear',   size: 1.2,  speed: 46, lane: 'ground' },
        { id: 'dog',   name: 'Dog',   art: 'dog',   sound: 'dog',   gait: 'trot',   cel: 'jump',   size: 0.92, speed: 40, lane: 'ground' },
        { id: 'cat',   name: 'Cat',   art: 'cat',   sound: 'cat',   gait: 'prowl',  cel: 'stretch',size: 0.88, speed: 28, lane: 'ground' },
        { id: 'duck',  name: 'Duck',  art: 'duck',  sound: 'duck',  gait: 'waddle', cel: 'flap',   size: 0.82, speed: 22, lane: 'ground' },
        { id: 'hen',   name: 'Hen',   art: 'hen',   sound: 'hen',   gait: 'peck',   cel: 'flap',   size: 0.8,  speed: 32, lane: 'ground' }
      ]
    },
    jungle: {
      label: 'Jungle',
      icon: '🌴',
      cast: [
        { id: 'lion',     name: 'Lion',     art: 'lion',     sound: 'lion',     gait: 'prowl',   cel: 'roar',   size: 1.14, speed: 26, lane: 'ground' },
        { id: 'elephant', name: 'Elephant', art: 'elephant', sound: 'elephant', gait: 'stomp',   cel: 'stomp',  size: 1.35, speed: 18, lane: 'ground' },
        { id: 'monkey',   name: 'Monkey',   art: 'monkey',   sound: 'monkey',   gait: 'bounce',  cel: 'spin',   size: 0.92, speed: 42, lane: 'ground' },
        { id: 'frog',     name: 'Frog',     art: 'frog',     sound: 'frog',     gait: 'hop',     cel: 'hop',    size: 0.78, speed: 34, lane: 'ground' },
        { id: 'snake',    name: 'Snake',    art: 'snake',    sound: 'snake',    gait: 'slither', cel: 'wiggle', size: 1.0,  speed: 24, lane: 'ground' },
        { id: 'parrot',   name: 'Parrot',   art: 'parrot',   sound: 'parrot',   gait: 'fly',     cel: 'flyup',  size: 0.86, speed: 44, lane: 'air' },
        { id: 'owl',      name: 'Owl',      art: 'owl',      sound: 'owl',      gait: 'fly',     cel: 'flyup',  size: 0.9,  speed: 30, lane: 'air' }
      ]
    }
  };

  global.ART = ART;
  global.SCENES = SCENES;
})(window);
