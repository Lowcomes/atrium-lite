import React, { useEffect, useRef, useState } from "react";
import Map from "ol/Map.js";
import View from "ol/View.js";
import Overlay from "ol/Overlay.js";
import OSM from "ol/source/OSM.js";
import TileLayer from "ol/layer/Tile.js";
import { fromLonLat, toLonLat } from "ol/proj.js";
import { boundingExtent } from "ol/extent.js";
import { defaults as interactions } from "ol/interaction/defaults.js";
import { defaults as controls } from "ol/control/defaults.js";
import "ol/ol.css";
import "./property-map.css";
function project({ lat, lng }) {
  return fromLonLat([lng, Math.max(-85.05112878, Math.min(85.05112878, lat))]);
}
export function PropertyMap({
  pins,
  selected,
  focus,
  onSelect,
  onPick,
  compact = false,
}) {
  const holder = useRef(null);
  const instance = useRef(null);
  const callbacks = useRef({ onSelect, onPick });
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    callbacks.current = { onSelect, onPick };
  }, [onSelect, onPick]);
  useEffect(() => {
    if (!holder.current) return;
    const source = new OSM({ transition: 0 });
    const tiles = new TileLayer({ source, className: "atrium-tiles" });
    const map = new Map({
      target: holder.current,
      layers: [tiles],
      controls: controls({
        attributionOptions: { collapsible: false },
        rotate: false,
        zoomOptions: {
          zoomInTipLabel: "Приблизить",
          zoomOutTipLabel: "Отдалить",
        },
      }),
      interactions: interactions({
        altShiftDragRotate: false,
        pinchRotate: false,
        mouseWheelZoom: false,
      }),
      view: new View({
        center: fromLonLat([49.106, 55.796]),
        zoom: 11,
        maxZoom: 19,
        minZoom: 2,
        enableRotation: false,
      }),
    });
    const target = holder.current;
    source.on("tileloaderror", () => setUnavailable(true));
    source.on("tileloadend", () => {
      setUnavailable(false);
      target.dataset.tiles = "loaded";
    });
    map.on("singleclick", (event) => {
      if (!callbacks.current.onPick) return;
      const [lng, lat] = toLonLat(event.coordinate);
      callbacks.current.onPick({
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
      });
    });
    instance.current = map;
    return () => {
      instance.current = null;
      map.setTarget(undefined);
      map.dispose();
      source.dispose();
    };
  }, []);
  const fitKey = pins.map((p) => [p.id, p.lng, p.lat].join(":")).join("|");
  const lastFit = useRef("");
  useEffect(() => {
    const map = instance.current;
    if (!map) return;
    const valid = pins.filter(
      (p) => Number.isFinite(p.lat) && Number.isFinite(p.lng),
    );
    const markers = valid.map((p) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className =
        "property-pin" +
        (p.warning ? " warning" : "") +
        (p.id === selected ? " active" : "");
      el.title = p.name;
      el.setAttribute("aria-label", p.name);
      el.setAttribute("aria-pressed", String(p.id === selected));
      el.onclick = () => callbacks.current.onSelect?.(p.id);
      const marker = new Overlay({
        element: el,
        position: project(p),
        positioning: "bottom-center",
        stopEvent: true,
      });
      map.addOverlay(marker);
      if (el.parentElement)
        el.parentElement.style.zIndex = p.id === selected ? "5" : "1";
      return marker;
    });
    if (!focus && fitKey !== lastFit.current && valid.length) {
      map.getView().fit(boundingExtent(valid.map(project)), {
        padding: [48, 35, 36, 35],
        maxZoom: 15,
      });
    }
    lastFit.current = focus ? "" : fitKey;
    return () => {
      markers.forEach((marker) => {
        map.removeOverlay(marker);
        marker.dispose();
      });
    };
  }, [pins, selected, fitKey, focus]);
  const lat = focus?.lat,
    lng = focus?.lng;
  useEffect(() => {
    if (lat === undefined || lng === undefined || !instance.current) return;
    const view = instance.current.getView();
    view.setCenter(project({ lat, lng }));
    view.setZoom(Math.max(view.getZoom() || 0, compact ? 17 : 15));
  }, [lat, lng, compact]);
  return (
    <div className={"property-map" + (compact ? " compact" : "")}>
      <div
        className="property-canvas"
        ref={holder}
        role="region"
        aria-label={compact ? "Выбор точки объекта" : "Карта недвижимости"}
        tabIndex={0}
      />
      {unavailable && (
        <span className="map-warning" role="status">
          Подложка недоступна. Проверьте подключение к OpenStreetMap.
        </span>
      )}
    </div>
  );
}
