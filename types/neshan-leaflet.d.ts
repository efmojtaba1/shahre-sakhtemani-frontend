/** حداقل تایپ‌های Leaflet / Leaflet.draw برای SDK نقشه نشان */
declare namespace L {
  interface PathOptions {
    color?: string;
    fillColor?: string;
    fillOpacity?: number;
    weight?: number;
    opacity?: number;
  }

  interface CircleOptions extends PathOptions {
    radius?: number;
  }
  class LatLng {
    lat: number;
    lng: number;
    constructor(lat: number, lng: number);
  }

  /** رویداد عمومی Leaflet — کلیک نقشه latlng دارد و لایه‌های draw شده layer */
  interface LeafletEvent {
    layer?: Layer;
    latlng?: LatLng;
  }

  type LayerTarget = Map | FeatureGroup;

  class Layer {
    addTo(target: LayerTarget): this;
    remove(): this;
  }

  class FeatureGroup extends Layer {
    clearLayers(): this;
    addLayer(layer: Layer): this;
    getLayers(): Layer[];
    getBounds(): unknown;
  }

  class Polygon extends Layer {
    constructor(latlngs: LatLng[] | LatLng[][], options?: Record<string, unknown>);
    getLatLngs(): LatLng[] | LatLng[][];
  }

  class Circle extends Layer {
    constructor(latlng: LatLng, options?: CircleOptions);
    getLatLng(): LatLng;
    getRadius(): number;
  }

  class Control {
    constructor(options?: Record<string, unknown>);
  }

  class Map {
    constructor(element: string | HTMLElement, options?: Record<string, unknown>);
    addLayer(layer: Layer): this;
    addControl(control: Control): this;
    remove(): void;
    on(type: string, fn: (e: LeafletEvent) => void): this;
    fitBounds(bounds: unknown, options?: Record<string, unknown>): this;
    setView(center: [number, number] | LatLng, zoom: number): this;
    getZoom(): number;
  }

  namespace Control {
    class Draw extends Control {
      constructor(options?: Record<string, unknown>);
    }
  }

  namespace Draw {
    /** CREATED: پایان رسم یک لایه؛ DRAWSTART/DRAWSTOP: شروع/پایان حالت رسم */
    const Event: { CREATED: string; DRAWSTART: string; DRAWSTOP: string };
  }

  interface MarkerOptions {
    icon?: DivIcon;
    draggable?: boolean;
    keyboard?: boolean;
  }

  class DivIcon {
    constructor(options?: Record<string, unknown>);
  }

  class Marker extends Layer {
    constructor(latlng: LatLng, options?: MarkerOptions);
    setLatLng(latlng: LatLng): this;
    getLatLng(): LatLng;
    on(type: string, fn: (e: LeafletEvent) => void): this;
  }

  function marker(latlng: LatLng, options?: MarkerOptions): Marker;
  function divIcon(options?: Record<string, unknown>): DivIcon;

  function latLng(lat: number, lng: number): LatLng;
  class Polyline extends Layer {
    constructor(latlngs: LatLng[], options?: PathOptions);
  }

  function polygon(
    latlngs: LatLng[] | LatLng[][],
    options?: Record<string, unknown>
  ): Polygon;
  function polyline(latlngs: LatLng[], options?: PathOptions): Polyline;
  function circle(latlng: LatLng, options?: CircleOptions): Circle;
  class CircleMarker extends Layer {
    constructor(latlng: LatLng, options?: CircleOptions);
    setLatLng(latlng: LatLng): this;
  }
  function circleMarker(latlng: LatLng, options?: CircleOptions): CircleMarker;
  function latLngBounds(latlngs: LatLng[]): { pad: (n: number) => unknown };
}
