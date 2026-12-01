// Court map on /locations/. Pins come from tools/content/court-map.json via
// tools/build_pages.py (inlined as #court-map-data). City level only, jittered.
(function () {
  function start() {
    var el = document.getElementById('court-map');
    var raw = document.getElementById('court-map-data');
    if (!el || !raw || !window.L) return;
    var data = JSON.parse(raw.textContent);
    var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;

    var utah = L.latLngBounds([36.9, -114.1], [42.05, -109.0]);
    var map = L.map(el, {
      scrollWheelZoom: false,          // page scroll stays page scroll; use +/- or click first
      dragging: !touch,                // on phones, one finger scrolls the page until they tap in
      tap: !touch,
      maxBounds: utah.pad(0.35),
      minZoom: 6,
      maxZoom: 13,                     // stop before street level: pins are approximate
      zoomSnap: 0.5
    });
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
    }).addTo(map);

    var pins = data.pins;
    var group = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 48,
      spiderfyOnMaxZoom: true,
      iconCreateFunction: function (c) {
        var n = c.getChildCount();
        var size = n >= 20 ? 'lg' : n >= 6 ? 'md' : '';
        var px = n >= 20 ? 50 : n >= 6 ? 42 : 34;
        return L.divIcon({ html: String(n), className: 'cm-cluster ' + size, iconSize: [px, px] });
      }
    });
    var icon = L.divIcon({ className: 'cm-pin', iconSize: [16, 16] });
    var perCity = {};
    pins.forEach(function (p) { perCity[p[2]] = (perCity[p[2]] || 0) + 1; });
    pins.forEach(function (p) {
      var city = p[2], n = perCity[city], link = data.links[city];
      var html = '<b>' + city + ', UT</b>' + n + (n === 1 ? ' court' : ' courts') + ' in this area' +
        (link ? '<br><a href="' + link + '">Courts in ' + city + ' &rarr;</a>' : '');
      group.addLayer(L.marker([p[0], p[1]], { icon: icon, title: city, alt: 'Court in the ' + city + ' area' }).bindPopup(html));
    });
    map.addLayer(group);
    map.fitBounds(group.getBounds().pad(0.08));

    // Wheel zoom only after the visitor clicks into the map.
    map.on('click focus', function () { map.scrollWheelZoom.enable(); });
    el.addEventListener('mouseleave', function () { map.scrollWheelZoom.disable(); });

    var btn = el.parentNode.querySelector('.court-map-touch');
    if (touch && btn) {
      btn.hidden = false;
      btn.addEventListener('click', function () {
        map.dragging.enable(); if (map.tap) map.tap.enable();
        btn.hidden = true;
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
