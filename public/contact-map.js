(() => {
  const panel = document.getElementById("map");
  const destination = decodeURIComponent(panel.dataset.destination);
  const [lat, lng] = destination.split(",").map(Number);
  const fallback = () => location.replace("https://maps.google.com/maps?" +
    new URLSearchParams({ q: destination, z: "16", output: "embed" }));
  window.gm_authFailure = fallback;
  window.initWarehouseMap = () => {
    const ink = "#20362a";
    const map = new google.maps.Map(panel, {
      center: { lat, lng }, zoom: 14, mapTypeControl: false, streetViewControl: false,
      fullscreenControl: false, clickableIcons: false,
      styles: [
        { elementType: "geometry", stylers: [{ color: "#263b30" }] },
        { featureType: "road", elementType: "geometry", stylers: [{ color: "#74836a" }] },
        { featureType: "landscape.natural", elementType: "geometry", stylers: [{ color: "#405342" }] },
        { featureType: "water", elementType: "geometry", stylers: [{ color: "#162f30" }] },
        { elementType: "labels", stylers: [{ visibility: "off" }] }
      ]
    });
    new google.maps.Marker({ map, position: { lat, lng }, icon: {
      path: "M0 0C-3 -5 -14 -15 -14 -24A14 14 0 1 1 14 -24C14 -15 3 -5 0 0Z",
      scale: 1.15, fillColor: "#ebd6a1",
      fillOpacity: 1, strokeColor: ink, strokeWeight: 2
    } });
    google.maps.event.addListenerOnce(map, "idle", () => map.panBy(0, -panel.clientHeight * .20));
  };
  const loader = document.createElement("script");
  loader.src = "https://maps.googleapis.com/maps/api/js?" + new URLSearchParams({
    key: decodeURIComponent(panel.dataset.key), callback: "initWarehouseMap", loading: "async"
  });
  loader.onerror = fallback;
  document.head.append(loader);
})();
