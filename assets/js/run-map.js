(function () {
  "use strict";

  var mapEl = document.getElementById("run-map");
  var points = window.runMapPoints;
  if (!mapEl || !points || !points.length || typeof L === "undefined") return;

  var map = L.map(mapEl, { scrollWheelZoom: false }).setView([points[0].lat, points[0].lng], 13);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19,
    subdomains: "abc"
  }).addTo(map);

  // Runs that start at the same place would cover each other's pins, so they share one.
  var SAME_PLACE_METERS = 100;
  var places = [];
  points.forEach(function (p) {
    var place = places.filter(function (q) {
      return map.distance([q.lat, q.lng], [p.lat, p.lng]) < SAME_PLACE_METERS;
    })[0];
    if (place) {
      place.runs.push(p);
    } else {
      places.push({ lat: p.lat, lng: p.lng, runs: [p] });
    }
  });

  function popupFor(runs) {
    var p = runs[0];
    if (runs.length === 1) {
      return "<strong>" + p.title + "</strong>" +
        (p.location ? "<br>" + p.location : "") +
        '<br><a href="' + p.url + '">Read the post &rarr;</a>';
    }
    return "<strong>" + (p.location || "Same start") + "</strong><br>" + runs.length + " runs from here" +
      '<ul class="run-map-runs">' +
      runs.map(function (run) { return '<li><a href="' + run.url + '">' + run.title + "</a></li>"; }).join("") +
      "</ul>";
  }

  var bounds = [];
  places.forEach(function (place) {
    var count = place.runs.length;
    var icon = L.divIcon({
      className: "run-map-marker",
      html: "👟" + (count > 1 ? '<span class="run-map-count">' + count + "</span>" : ""),
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14]
    });
    L.marker([place.lat, place.lng], {
      icon: icon,
      title: count > 1 ? count + " runs, " + place.runs[0].location : place.runs[0].title
    }).addTo(map).bindPopup(popupFor(place.runs));
    bounds.push([place.lat, place.lng]);
  });

  if (bounds.length > 1) {
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
  }
})();
