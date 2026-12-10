const ae = () => typeof crypto < "u" && typeof crypto.randomUUID == "function" ? crypto.randomUUID() : `req-${Date.now()}-${Math.random().toString(36).slice(2)}`;
class re {
  constructor() {
    this.pending = /* @__PURE__ */ new Map(), this.subscribers = /* @__PURE__ */ new Map(), this.handleMessage = (e) => {
      const t = e.data;
      if (!(!t || typeof t != "object")) {
        if (t.kind === "response") {
          this.handleResponse(t);
          return;
        }
        t.kind === "push" && this.handlePush(t);
      }
    }, self.addEventListener("message", this.handleMessage);
  }
  call(e, t) {
    const r = ae(), s = { kind: "request", id: r, method: e, params: t };
    return new Promise((n, d) => {
      this.pending.set(r, { resolve: n, reject: d }), self.postMessage(s);
    });
  }
  emit(e, t) {
    const r = { kind: "event", method: e, params: t };
    self.postMessage(r);
  }
  subscribe(e, t) {
    let r = this.subscribers.get(e);
    return r || (r = /* @__PURE__ */ new Set(), this.subscribers.set(e, r)), r.add(t), () => {
      r?.delete(t);
    };
  }
  handleResponse(e) {
    const t = this.pending.get(e.id);
    t && (this.pending.delete(e.id), e.ok ? t.resolve(e.result) : t.reject(new Error(e.error ?? "RPC call failed.")));
  }
  handlePush(e) {
    const t = this.subscribers.get(e.channel);
    if (t?.size)
      for (const r of [...t])
        r(e.payload);
  }
}
let A = null;
const z = () => (A || (A = new re()), A), ie = (a) => String(a ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;"), L = /* @__PURE__ */ new Set(), I = (a, e) => {
  try {
    return a.run(e);
  } catch (t) {
    return L.has(a.source) || (L.add(a.source), console.warn(`[DisplayDuck] Template expression failed: {{ ${a.source} }}`, t)), "";
  }
}, C = (a, e) => {
  let t = "";
  for (const r of a) {
    if (r.type === "text") {
      t += r.value;
      continue;
    }
    if (r.type === "expr") {
      t += ie(I(r, e));
      continue;
    }
    if (r.type === "if") {
      I(r, e) && (t += C(r.children, e));
      continue;
    }
    const s = I(r, e);
    if (Array.isArray(s))
      for (const n of s) {
        const d = Object.create(e);
        d.__item = n, t += C(r.children, d);
      }
  }
  return t;
}, se = (a, e) => C(a, e), oe = (a) => {
  if (typeof a != "function")
    return !1;
  const e = a;
  return e._isSignal === !0 && typeof e.set == "function" && typeof e.subscribe == "function";
}, U = (a) => {
  let e = a;
  const t = /* @__PURE__ */ new Set(), r = (() => e);
  return r._isSignal = !0, r.set = (s) => {
    if (!Object.is(e, s)) {
      e = s;
      for (const n of t)
        n(e);
    }
  }, r.update = (s) => {
    r.set(s(e));
  }, r.subscribe = (s) => (t.add(s), () => t.delete(s)), r;
}, ne = /* @__PURE__ */ new Set([
  // Worker/message-channel plumbing the RPC layer itself needs.
  "self",
  "postMessage",
  "addEventListener",
  "removeEventListener",
  "dispatchEvent",
  "onmessage",
  "onmessageerror",
  "onerror",
  "onunhandledrejection",
  "onrejectionhandled",
  "name",
  "close",
  // Timers / scheduling.
  "setTimeout",
  "clearTimeout",
  "setInterval",
  "clearInterval",
  "queueMicrotask",
  // Pure computation / encoding -- no network, no storage, no cross-context reach.
  "crypto",
  "Crypto",
  "CryptoKey",
  "SubtleCrypto",
  "TextEncoder",
  "TextDecoder",
  "structuredClone",
  "atob",
  "btoa",
  "URL",
  "URLSearchParams",
  "AbortController",
  "AbortSignal",
  // Pure string -> detached-tree parsing, no network/storage/rendering side
  // effects (parsed <script> tags are inert) -- safe to keep in a worker.
  "DOMParser",
  "XMLSerializer",
  "console",
  "performance",
  "Performance",
  "PerformanceEntry",
  "PerformanceMark",
  "PerformanceMeasure",
  // Standard ECMAScript built-ins.
  "Object",
  "Array",
  "Function",
  "Boolean",
  "Symbol",
  "Error",
  "EvalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError",
  "AggregateError",
  "Number",
  "BigInt",
  "Math",
  "Date",
  "String",
  "RegExp",
  "JSON",
  "Promise",
  "Proxy",
  "Reflect",
  "Map",
  "Set",
  "WeakMap",
  "WeakSet",
  "WeakRef",
  "FinalizationRegistry",
  "ArrayBuffer",
  "SharedArrayBuffer",
  "DataView",
  "Int8Array",
  "Uint8Array",
  "Uint8ClampedArray",
  "Int16Array",
  "Uint16Array",
  "Int32Array",
  "Uint32Array",
  "Float32Array",
  "Float64Array",
  "BigInt64Array",
  "BigUint64Array",
  "globalThis",
  "undefined",
  "NaN",
  "Infinity",
  "parseInt",
  "parseFloat",
  "isNaN",
  "isFinite",
  "encodeURIComponent",
  "decodeURIComponent",
  "encodeURI",
  "decodeURI"
]), le = () => {
  const a = self;
  for (const e of Object.getOwnPropertyNames(a))
    if (!ne.has(e))
      try {
        delete a[e];
      } catch {
      }
};
le();
const ce = (a, e) => {
  const t = [];
  for (const r of Object.keys(a)) {
    const s = a[r];
    oe(s) && t.push(s.subscribe(() => e()));
  }
  return () => {
    for (const r of t)
      r();
  };
}, de = (a, e) => new Proxy(
  { payload: e },
  {
    get(t, r) {
      if (typeof r != "string")
        return;
      if (r in t)
        return t[r];
      const s = a[r];
      return typeof s == "function" ? s.bind(a) : s;
    },
    has(t, r) {
      return typeof r != "string" ? !1 : r in t || r in a;
    }
  }
), _ = "{{ASSETS}}", pe = /\{\{pack-install-path\}\}\/([^"')\s]+)/g, W = (a, e) => {
  const t = e.trim().replace(/^\.\/+/, "").replace(/^\/+/, "");
  return !a || !t ? e : `${a.replace(/\/+$/, "")}/${t}`;
}, q = (a, e) => {
  if (!e)
    return a;
  let t = a;
  return t.includes(_) && (t = t.replaceAll(_, e)), t.replace(pe, (r, s) => W(e, s));
};
class he {
  constructor(e, t) {
    this.rpc = e, this.selector = t;
  }
  setText(e) {
    this.rpc.emit("dom.setText", { selector: this.selector, text: e });
  }
  setAttribute(e, t) {
    this.rpc.emit("dom.setAttribute", { selector: this.selector, name: e, value: t });
  }
  removeAttribute(e) {
    this.rpc.emit("dom.removeAttribute", { selector: this.selector, name: e });
  }
  setStyle(e, t) {
    this.rpc.emit("dom.setStyle", { selector: this.selector, property: e, value: t });
  }
  addClass(...e) {
    this.rpc.emit("dom.addClass", { selector: this.selector, names: e });
  }
  removeClass(...e) {
    this.rpc.emit("dom.removeClass", { selector: this.selector, names: e });
  }
  toggleClass(e, t) {
    this.rpc.emit("dom.toggleClass", { selector: this.selector, name: e, on: t });
  }
  async getRect() {
    return this.rpc.call("dom.getRect", { selector: this.selector });
  }
}
let ue = class {
  get config() {
    return this._getConfig();
  }
  /** The full payload the host mounted this widget with (id, name,
   * directory, configuredWidgetId, config) -- most packs only need
   * `config`, but this is available for cases that need the widget's own
   * identity, e.g. distinguishing which manifest entry a shared bundle is
   * running as. */
  get payload() {
    return this._getPayload();
  }
  on(e, t, r) {
    return this._onRegister(e, t, r);
  }
  /** Pushed by the host's real ResizeObserver on the mount element -- a
   * worker can't do a synchronous getBoundingClientRect() read cheaply
   * (every read would be a round-trip), so this is push, not pull. */
  onResize(e) {
    return this._onResizeRegister(e);
  }
  /** Internal: called once by createWidgetClass() right after construction. */
  _attach(e) {
    this.dom = e.dom, this.assets = e.assets, this.network = e.network, this.media = e.media, this.audio = e.audio, this.metrics = e.metrics, this.storage = e.storage, this.permissions = e.permissions, this.app = e.app, this._getConfig = e.getConfig, this._getPayload = e.getPayload, this._onRegister = e.onRegister, this._onResizeRegister = e.onResizeRegister;
  }
};
const ye = (a, e) => {
  const t = z();
  let r = null, s = {}, n = {}, d = "", h = [], b = [], u = !1, m = !1, v = () => {
  };
  const x = /* @__PURE__ */ new Map();
  let E = null;
  const j = (i, o, c) => {
    let p = x.get(i);
    p || (p = /* @__PURE__ */ new Map(), x.set(i, p));
    let y = p.get(o);
    return y || (y = /* @__PURE__ */ new Set(), p.set(o, y), t.emit("on.register", { eventName: i, selector: o })), y.add(c), E ??= t.subscribe("dom-event", (T) => {
      const f = T, k = x.get(f.eventName)?.get(f.selector);
      if (k)
        for (const te of [...k])
          te(f);
    }), () => {
      y?.delete(c);
    };
  }, P = /* @__PURE__ */ new Set();
  let N = null;
  const V = (i) => (P.add(i), N ??= t.subscribe("resize", (o) => {
    const c = o;
    for (const p of [...P])
      p(c);
  }), () => {
    P.delete(i);
  }), $ = {
    fetch: (i) => t.call("network.fetch", { url: i }),
    fetchAsDataUrl: (i) => t.call("network.fetchAsDataUrl", { url: i }),
    checkIframeEmbeddable: (i) => t.call("app.checkIframeEmbeddable", { url: i }),
    request: (i, o) => t.call("network.request", {
      url: i,
      method: o?.method ?? "GET",
      headers: o?.headers,
      body: o?.body
    })
  }, B = {
    get: (i) => t.call("storage.get", { key: i }),
    set: (i, o) => t.call("storage.set", { key: i, value: o }),
    remove: (i) => t.call("storage.remove", { key: i })
  }, S = /* @__PURE__ */ new Map();
  let D = null;
  const K = {
    playHls: (i) => t.call("media.playHls", { url: i }),
    stop: () => t.call("media.stop"),
    setVolume: (i) => t.call("media.setVolume", { volume: i }),
    setMuted: (i) => t.call("media.setMuted", { muted: i }),
    on: (i, o) => {
      let c = S.get(i);
      return c || (c = /* @__PURE__ */ new Set(), S.set(i, c)), c.add(o), D ??= t.subscribe("media-event", (p) => {
        const { eventName: y, detail: T } = p, f = S.get(y);
        if (f)
          for (const k of [...f])
            k(T);
      }), () => {
        c?.delete(o);
      };
    }
  }, G = {
    listDevices: (i) => t.call("audio.listDevices", { vendor: i }),
    setVolume: (i, o, c) => t.call("audio.setVolume", { vendor: i, deviceId: o, volumePercent: c }),
    setMuted: (i, o, c) => t.call("audio.setMuted", { vendor: i, deviceId: o, muted: c })
  };
  let H = null, g = null;
  const J = {
    subscribe: (i, o) => (g = o, H ??= t.subscribe("metrics-update", (c) => {
      g?.(c);
    }), t.call("metrics.subscribe", { intervalMs: i }), () => {
      g = null, t.call("metrics.unsubscribe").catch(() => {
      });
    })
  }, X = {
    has: (i) => h.includes(i),
    get requested() {
      return b;
    }
  }, Q = {
    setLoading: (i) => t.emit("app.setLoading", { loading: i }),
    focusView: () => t.call("app.focusView"),
    setRequireFocus: (i) => t.call("app.setRequireFocus", { required: i }),
    isViewFocused: () => t.call("app.isViewFocused"),
    switchView: (i) => t.call("app.switchView", { viewNumber: i })
  }, Y = {
    query: (i) => new he(t, i)
  }, Z = {
    resolve: (i) => W(d, i)
  }, M = () => {
    if (u = !1, !r || m)
      return;
    const i = de(r, s), o = q(se(e.template, i), d), c = q(e.styles, d);
    t.emit("render", { html: o, styles: c }), r.afterRender?.();
  }, ee = () => {
    u || m || (u = !0, queueMicrotask(() => {
      !m && u && M();
    }));
  };
  t.subscribe("init", (i) => {
    const o = i;
    s = o.payload ?? {}, n = o.config ?? {}, d = o.assetsBaseUrl ?? "", h = o.grantedPermissions ?? [], b = o.requestedPermissions ?? [], r = new a(), r._attach({
      dom: Y,
      assets: Z,
      network: $,
      media: K,
      audio: G,
      metrics: J,
      storage: B,
      permissions: X,
      app: Q,
      getConfig: () => n,
      getPayload: () => s,
      onRegister: j,
      onResizeRegister: V
    }), v = ce(r, ee), r.onInit?.(), M();
  }), t.subscribe("payload-update", (i) => {
    const o = i;
    s = o.payload ?? {}, n = o.config ?? {}, r?.onUpdate?.(s), M();
  }), t.subscribe("destroy", () => {
    m = !0, u = !1, v(), E?.(), N?.(), D?.(), H?.(), g && (g = null, t.call("metrics.unsubscribe").catch(() => {
    })), r?.onDestroy?.();
  }), t.emit("ready");
}, me = async () => {
  const a = await z().call("media.getNowPlaying");
  return F(a);
}, fe = (a) => z().subscribe("now-playing", (e) => {
  a(F(e));
}), F = (a) => {
  if (!a)
    return {
      metadata: null,
      playback: null
    };
  const e = Number.isFinite(a.duration) ? a.duration ?? void 0 : void 0, t = ge(a.status), r = {
    title: a.title,
    artist: typeof a.artist == "string" ? a.artist : void 0,
    album: typeof a.album == "string" ? a.album : void 0,
    artworkUrl: typeof a.artworkUrl == "string" ? a.artworkUrl : void 0,
    artworkData: typeof a.artworkData == "string" ? a.artworkData : void 0,
    duration: e
  }, s = Number.isFinite(a.playbackRate) && a.playbackRate != null ? a.playbackRate : t === "playing" ? 1 : 0, n = !Number.isFinite(e) || (e ?? 0) <= 0, d = a.canSeek === !1, h = a.isLivestream === !0, b = /(chrome|msedge|firefox|brave|opera|vivaldi|arc)/i.test(a.app ?? ""), u = /\blive\b|🔴|\[live\]|\(live\)/i.test(a.title ?? ""), m = (e ?? 0) >= 10800, v = b && t === "playing" && (u || m);
  return {
    app: typeof a.app == "string" ? a.app : void 0,
    metadata: r,
    playback: {
      status: t,
      position: Number.isFinite(a.elapsedTime) && a.elapsedTime != null ? a.elapsedTime : 0,
      shuffle: !1,
      repeatMode: "none",
      playbackRate: s,
      isLivestream: h || n || d || v,
      canNext: a.canNext ?? void 0,
      canPrevious: a.canPrevious ?? void 0,
      canPlay: a.canPlay ?? void 0,
      canPause: a.canPause ?? void 0,
      canSeek: a.canSeek ?? void 0
    }
  };
}, ge = (a) => {
  switch ((a ?? "").toLowerCase()) {
    case "playing":
      return "playing";
    case "stopped":
      return "stopped";
    default:
      return "paused";
  }
}, R = () => ({
  metadata: null,
  playback: null
}), w = (a) => ({
  app: a.app,
  metadata: a.metadata ? { ...a.metadata } : null,
  playback: a.playback ? { ...a.playback } : null
});
let be = class extends ue {
  constructor() {
    super(...arguments), this.currentMedia = R(), this.unsubscribeNowPlaying = null, this.unsubscribeResize = null, this.tickerId = null, this.swapTimerId = null, this.inactiveHideTimerId = null, this.pendingInactiveMedia = null, this.lastNowPlayingKey = "", this.lastTickAt = 0, this.playbackAnchorAtMs = 0, this.playbackAnchorPosition = 0, this.entering = !1, this.hasRendered = !1, this.fadeMs = 250, this.inactiveHideDelayMs = 5e3, this.verticalLayoutTolerancePx = 2, this.mediaState = U(R()), this.playerStyleClassState = U("horizontal-player");
  }
  onInit() {
    this.unsubscribeResize = this.onResize((e) => {
      this.updatePlayerSize(e.width, e.height), this.checkTextOverflow(), this.updateProgressElement();
    }), this.startProgressTicker(), this.initializeMedia();
  }
  onUpdate() {
    this.checkTextOverflow(), this.updateProgressElement();
  }
  afterRender() {
    this.updateProgressElement(), this.hasRendered = !0, this.entering && this.fadeIn(), this.checkTextOverflow();
  }
  onDestroy() {
    this.unsubscribeNowPlaying && (this.unsubscribeNowPlaying(), this.unsubscribeNowPlaying = null), this.unsubscribeResize && (this.unsubscribeResize(), this.unsubscribeResize = null), this.tickerId && (clearInterval(this.tickerId), this.tickerId = null), this.swapTimerId && (clearTimeout(this.swapTimerId), this.swapTimerId = null), this.inactiveHideTimerId && (clearTimeout(this.inactiveHideTimerId), this.inactiveHideTimerId = null);
  }
  isEntering() {
    return this.entering;
  }
  showWidget() {
    return !this.autoHide() || this.hasMetadata();
  }
  playerClass() {
    return `playback-info ${this.playerStyleClass()}${this.rightAlign() ? " align-right" : ""}`;
  }
  playerStyleClass() {
    return this.playerStyleClassState();
  }
  hideCover() {
    return this.booleanConfig("hideCover", !1);
  }
  // Reserve the cover's space for the whole track, also while its artwork is still missing.
  showCover() {
    return !this.hideCover() && this.hasMetadata();
  }
  hasMetadata() {
    return !!this.nowPlaying().metadata;
  }
  artistText() {
    return this.nowPlaying().metadata?.artist?.trim() || "";
  }
  titleText() {
    return this.nowPlaying().metadata?.title?.trim() || "";
  }
  albumText() {
    return this.nowPlaying().metadata?.album?.trim() || "";
  }
  artworkSource() {
    const e = this.nowPlaying().metadata;
    if (!e)
      return "";
    const t = e.artworkData?.trim() ?? "";
    return t ? t.startsWith("data:") ? t : `data:image/jpeg;base64,${t}` : e.artworkUrl?.trim() ?? "";
  }
  showLiveIndicator() {
    return !!this.nowPlaying().playback?.isLivestream;
  }
  showHorizontalTrack() {
    return this.hasMetadata() && !this.showLiveIndicator() && this.playerStyleClass() === "horizontal-player";
  }
  showVerticalTrack() {
    return this.hasMetadata() && !this.showLiveIndicator() && this.playerStyleClass() === "vertical-player";
  }
  progressPercent() {
    const e = this.currentMedia.metadata?.duration ?? 0, t = this.currentMedia.playback?.position ?? 0;
    if (!Number.isFinite(e) || e <= 0)
      return 0;
    const r = t / e * 100;
    return Math.max(0, Math.min(100, Math.round(r * 100) / 100));
  }
  showShadows() {
    return this.booleanConfig("shadow", !1);
  }
  // Not `media()`: the widget runtime assigns its media API to `this.media`, which would shadow it.
  nowPlaying() {
    return this.mediaState();
  }
  autoHide() {
    return this.booleanConfig("autoHide", !1);
  }
  rightAlign() {
    return this.booleanConfig("rightAlign", !1);
  }
  scrollText() {
    return this.booleanConfig("scrollText", !1);
  }
  orientation() {
    const e = String(this.configValue("orientation", "auto")).trim().toLowerCase();
    return e === "horizontal" || e === "vertical" ? e : "auto";
  }
  configValue(e, t) {
    return this.config[e] ?? t;
  }
  booleanConfig(e, t) {
    return this.configValue(e, t) === !0;
  }
  async initializeMedia() {
    try {
      this.applyMedia(await me()), this.unsubscribeNowPlaying = fe((e) => {
        this.applyMedia(e);
      });
    } catch (e) {
      console.error("Failed to initialize Playback Info widget", e);
    }
  }
  applyMedia(e) {
    if (!e.metadata) {
      this.scheduleInactiveHide(e);
      return;
    }
    this.inactiveHideTimerId && (clearTimeout(this.inactiveHideTimerId), this.inactiveHideTimerId = null), this.pendingInactiveMedia = null, e = this.keepTrackArtwork(e);
    const t = this.buildNowPlayingKey(e), r = t !== this.lastNowPlayingKey;
    r && (this.lastNowPlayingKey = t);
    const s = performance.now(), n = e.playback;
    if (n) {
      const d = Number.isFinite(n.position) ? n.position : 0, h = this.clampPositionToDuration(d, e);
      e = {
        ...e,
        playback: {
          ...n,
          position: h
        }
      }, this.playbackAnchorAtMs = s, this.playbackAnchorPosition = h;
    } else
      this.playbackAnchorAtMs = s, this.playbackAnchorPosition = 0;
    this.currentMedia = w(e), r && this.hasRendered ? this.crossfade() : this.swapTimerId || this.syncMediaState(), this.updateProgressElement();
  }
  scheduleInactiveHide(e) {
    if (this.pendingInactiveMedia = e, !this.currentMedia.metadata) {
      this.currentMedia = w(e), this.syncMediaState();
      return;
    }
    this.inactiveHideTimerId || (this.inactiveHideTimerId = setTimeout(() => {
      this.inactiveHideTimerId = null, this.lastNowPlayingKey = "", this.playbackAnchorAtMs = performance.now(), this.playbackAnchorPosition = 0, this.currentMedia = w(this.pendingInactiveMedia ?? R()), this.pendingInactiveMedia = null, this.syncMediaState(), this.updateProgressElement();
    }, this.inactiveHideDelayMs));
  }
  startProgressTicker(e = 250) {
    this.lastTickAt = performance.now(), this.tickerId = setInterval(() => {
      const t = performance.now(), r = (t - this.lastTickAt) / 1e3;
      this.lastTickAt = t, this.tickProgress(r);
    }, e);
  }
  tickProgress(e) {
    if (e <= 0)
      return;
    const t = this.currentMedia.playback;
    if (!t || t.status !== "playing" || (t.playbackRate ?? 0) <= 0)
      return;
    const r = this.derivedPosition(performance.now(), this.currentMedia);
    if (r == null)
      return;
    const s = this.clampPositionToDuration(r, this.currentMedia);
    Math.abs(s - t.position) < 0.05 || (this.currentMedia = {
      ...this.currentMedia,
      playback: {
        ...t,
        position: s
      }
    }, this.updateProgressElement());
  }
  derivedPosition(e, t) {
    const r = t.playback;
    if (!r)
      return null;
    const s = r.playbackRate ?? 0;
    if (s <= 0)
      return r.position ?? 0;
    if (this.playbackAnchorAtMs <= 0)
      return this.playbackAnchorAtMs = e, this.playbackAnchorPosition = r.position ?? 0, this.playbackAnchorPosition;
    const n = (e - this.playbackAnchorAtMs) / 1e3;
    return !Number.isFinite(n) || n < 0 ? r.position ?? 0 : (this.playbackAnchorPosition ?? 0) + n * s;
  }
  clampPositionToDuration(e, t) {
    const r = Number.isFinite(e) ? Math.max(0, e) : 0, s = t.metadata?.duration ?? 0;
    return Number.isFinite(s) && s > 0 ? Math.min(s, r) : r;
  }
  buildNowPlayingKey(e) {
    const t = e.metadata;
    return t ? [
      t.title ?? "",
      t.artist ?? "",
      t.album ?? ""
    ].join("|") : "";
  }
  // Players often send an update without artwork mid-track; keep the cover of the same track instead of dropping it.
  keepTrackArtwork(e) {
    const t = e.metadata, r = this.currentMedia.metadata;
    return !t || !r || t.artworkData?.trim() || t.artworkUrl?.trim() || this.buildNowPlayingKey(e) !== this.buildNowPlayingKey(this.currentMedia) ? e : {
      ...e,
      metadata: { ...t, artworkData: r.artworkData, artworkUrl: r.artworkUrl }
    };
  }
  updatePlayerSize(e, t) {
    const r = this.resolvePlayerStyleClass(Math.round(e), Math.round(t));
    this.playerStyleClassState() !== r && this.playerStyleClassState.set(r);
  }
  resolvePlayerStyleClass(e, t) {
    const r = this.orientation();
    return r === "horizontal" ? "horizontal-player" : r === "vertical" ? "vertical-player" : e - t > this.verticalLayoutTolerancePx ? "horizontal-player" : "vertical-player";
  }
  // Fade the current track out, swap the data, then fade the new one in.
  crossfade() {
    this.swapTimerId && clearTimeout(this.swapTimerId), this.dom.query('[data-role="now-playing"]').addClass("is-leaving"), this.swapTimerId = setTimeout(() => {
      this.swapTimerId = null, this.entering = !0, this.syncMediaState() || this.fadeIn();
    }, this.fadeMs);
  }
  fadeIn() {
    setTimeout(() => {
      this.entering = !1, this.dom.query('[data-role="now-playing"]').removeClass("is-leaving");
    }, 30);
  }
  async checkTextOverflow() {
    await Promise.all([
      this.updateOverflowState('[data-role="artist"]'),
      this.updateOverflowState('[data-role="title"]')
    ]);
  }
  async updateOverflowState(e) {
    if (!this.scrollText()) {
      this.dom.query(e).removeClass("scrolling");
      return;
    }
    const r = await this.dom.query(e).getRect(), s = r.scrollWidth > r.clientWidth;
    this.dom.query(e).toggleClass("scrolling", s), this.dom.query(`${e} span`).setStyle(
      "--scroll-amount",
      s ? `${r.clientWidth - r.scrollWidth}px` : "0px"
    );
  }
  updateProgressElement() {
    this.dom.query('[data-role="progress"]').setStyle("width", `${this.progressPercent()}%`);
  }
  syncMediaState() {
    const e = this.mediaState();
    return this.isRenderableMediaEqual(e, this.currentMedia) ? !1 : (this.mediaState.set(w(this.currentMedia)), !0);
  }
  isRenderableMediaEqual(e, t) {
    const r = e.metadata, s = t.metadata;
    return !r && !s ? !0 : !r || !s ? !1 : (e.app ?? "") === (t.app ?? "") && r.title === s.title && (r.artist ?? "") === (s.artist ?? "") && (r.album ?? "") === (s.album ?? "") && (r.artworkUrl ?? "") === (s.artworkUrl ?? "") && (r.artworkData ?? "") === (s.artworkData ?? "") && (r.duration ?? 0) === (s.duration ?? 0) && !!e.playback?.isLivestream == !!t.playback?.isLivestream;
  }
};
const l = (a, e) => e in a ? a : globalThis, ve = [
  { type: "if", source: "showWidget()", run: (a) => l(a, "showWidget").showWidget(), children: [
    { type: "text", value: `
  <div class="` },
    { type: "expr", source: "playerClass()", run: (a) => l(a, "playerClass").playerClass() },
    { type: "text", value: `">
    <div data-role="now-playing" class="now-playing` },
    { type: "if", source: "isEntering()", run: (a) => l(a, "isEntering").isEntering(), children: [
      { type: "text", value: " is-leaving" }
    ] },
    { type: "text", value: `">
      ` },
    { type: "if", source: "showCover()", run: (a) => l(a, "showCover").showCover(), children: [
      { type: "text", value: `
        <div class="cover-shell">
          ` },
      { type: "if", source: "artworkSource()", run: (a) => l(a, "artworkSource").artworkSource(), children: [
        { type: "text", value: `
            <div class="backdrop">
              <img src="` },
        { type: "expr", source: "artworkSource()", run: (a) => l(a, "artworkSource").artworkSource() },
        { type: "text", value: `" alt="Album Cover">
            </div>
          ` }
      ] },
      { type: "text", value: `
          <div class="cover">
            ` },
      { type: "if", source: "artworkSource()", run: (a) => l(a, "artworkSource").artworkSource(), children: [
        { type: "text", value: `
              <img class="cover-image" src="` },
        { type: "expr", source: "artworkSource()", run: (a) => l(a, "artworkSource").artworkSource() },
        { type: "text", value: `" alt="Album Cover">
            ` }
      ] },
      { type: "text", value: `
          </div>
        </div>
      ` }
    ] },
    { type: "text", value: `

      <div class="details  ` },
    { type: "if", source: "showShadows()", run: (a) => l(a, "showShadows").showShadows(), children: [
      { type: "text", value: "shadows" }
    ] },
    { type: "text", value: `">
        ` },
    { type: "if", source: "hasMetadata()", run: (a) => l(a, "hasMetadata").hasMetadata(), children: [
      { type: "text", value: `
          <div data-role="artist" class="artist">
            <span>` },
      { type: "expr", source: "artistText()", run: (a) => l(a, "artistText").artistText() },
      { type: "text", value: `</span>
          </div>
          <div data-role="title" class="title">
            <span>` },
      { type: "expr", source: "titleText()", run: (a) => l(a, "titleText").titleText() },
      { type: "text", value: `</span>
          </div>
          <div class="album">` },
      { type: "expr", source: "albumText()", run: (a) => l(a, "albumText").albumText() },
      { type: "text", value: `</div>

          ` },
      { type: "if", source: "showLiveIndicator()", run: (a) => l(a, "showLiveIndicator").showLiveIndicator(), children: [
        { type: "text", value: `
            <div class="live">Live <span></span></div>
          ` }
      ] },
      { type: "text", value: `

          ` },
      { type: "if", source: "showHorizontalTrack()", run: (a) => l(a, "showHorizontalTrack").showHorizontalTrack(), children: [
        { type: "text", value: `
            <div class="track inline-track">
              <div data-role="progress" class="progress" style="width: ` },
        { type: "expr", source: "progressPercent()", run: (a) => l(a, "progressPercent").progressPercent() },
        { type: "text", value: `%;"></div>
            </div>
          ` }
      ] },
      { type: "text", value: `
        ` }
    ] },
    { type: "text", value: `

        ` },
    { type: "if", source: "!hasMetadata()", run: (a) => !l(a, "hasMetadata").hasMetadata(), children: [
      { type: "text", value: `
          <div class="title no-metadata"><span>Nothing playing</span></div>
        ` }
    ] },
    { type: "text", value: `
      </div>
    </div>

    ` },
    { type: "if", source: "showVerticalTrack()", run: (a) => l(a, "showVerticalTrack").showVerticalTrack(), children: [
      { type: "text", value: `
      <div class="track block-track">
        <div data-role="progress" class="progress" style="width: ` },
      { type: "expr", source: "progressPercent()", run: (a) => l(a, "progressPercent").progressPercent() },
      { type: "text", value: `%;"></div>
      </div>
    ` }
    ] },
    { type: "text", value: `
  </div>
` }
  ] },
  { type: "text", value: `
` }
], ke = ".playback-info{display:flex;flex-direction:column;justify-content:center;width:100%;height:100%;color:var(--color-text);overflow:hidden;font-size:clamp(.9rem,var(--host-height, 240px) / 9,1.4rem)}.playback-info .now-playing{display:flex;align-items:center;gap:.1em;width:100%;min-height:0}.playback-info .cover-shell{--cover-size: min(28cqw, calc(var(--host-height, 240px) / 2.5));--cover-blur-padding: clamp(1rem, calc(var(--host-height, 240px) / 9.5), 1.5rem);--cover-glow-room: clamp(.55rem, calc(var(--host-height, 240px) / 16), .9rem);--cover-room-block: calc(var(--cover-blur-padding) + var(--cover-glow-room));--cover-room-inline-start: var(--cover-room-block);--cover-room-inline-end: var(--cover-room-block);--cover-shell-width: min( 100%, calc(var(--cover-size) + var(--cover-room-inline-start) + var(--cover-room-inline-end)) );position:relative;flex:0 0 auto;width:var(--cover-shell-width);height:min(100%,var(--cover-size) + var(--cover-room-block) * 2);box-sizing:border-box;isolation:isolate}.playback-info .cover{position:relative;display:flex;width:calc(100% - var(--cover-room-inline-start) - var(--cover-room-inline-end));height:calc(100% - var(--cover-room-block) * 2);margin-block:var(--cover-room-block);margin-inline-start:var(--cover-room-inline-start);margin-inline-end:var(--cover-room-inline-end);min-width:0;min-height:0;aspect-ratio:1/1;background:rgb(from var(--color-primary) r g b/.12);border-radius:.6em;overflow:hidden;box-sizing:border-box;z-index:2}.playback-info .backdrop{position:absolute;top:var(--cover-room-block);left:var(--cover-room-inline-start);width:calc(100% - var(--cover-room-inline-start) - var(--cover-room-inline-end));height:calc(100% - var(--cover-room-block) * 2);z-index:1;opacity:.92;filter:blur(.65em) saturate(2.1) brightness(1.16);pointer-events:none}.playback-info .backdrop img,.playback-info .cover-image{width:100%;height:100%;border-radius:.6em;object-fit:cover;display:block;box-sizing:border-box}.playback-info .cover-image{border:.18em solid rgb(from var(--color-text) r g b/.14);box-shadow:0 .8em 1.8em #00000038}.playback-info .backdrop img{transform:scale(1.02)}.playback-info .no-cover{display:flex;align-items:center;justify-content:center;width:100%;height:100%;border-radius:.6em;background:radial-gradient(circle at top,rgb(from var(--color-primary) r g b/.35),transparent 65%),linear-gradient(135deg,rgb(from var(--color-primary) r g b/.28),rgb(from var(--color-primary) r g b/.58));border:.18em solid rgb(from var(--color-text) r g b/.14);box-shadow:0 .8em 1.8em #0000002e;box-sizing:border-box}.playback-info .no-cover i{font-size:clamp(2rem,var(--host-width, 320px) / 8,3.4rem);opacity:.92}.playback-info .details{display:flex;flex:1 1 0;min-width:0;flex-direction:column;justify-content:center}.playback-info .details.shadows{filter:drop-shadow(-1px 1px 1px #000000)}.playback-info .artist,.playback-info .title,.playback-info .album,.playback-info .live{width:100%;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-transform:uppercase;line-height:1.05}.playback-info .artist,.playback-info .title{text-overflow:clip}.playback-info .artist span,.playback-info .title span{display:inline-block;opacity:1}.playback-info .artist.scrolling span,.playback-info .title.scrolling span{white-space:nowrap;animation:playback-scroll-fade 10s linear infinite;animation-delay:2s;animation-fill-mode:both;will-change:transform,opacity}.playback-info .artist{opacity:.8;font-size:1.1em;font-weight:300}.playback-info .title{font-size:1.28em;font-weight:700;margin-top:.06em}.playback-info .title.no-metadata{white-space:wrap}.playback-info .album{margin-top:.14em;opacity:.48;font-size:.82em;font-weight:300}.playback-info .live{display:flex;align-items:center;gap:.45em;margin-top:.5em;color:#ff7070;font-size:.82em;font-weight:700}.playback-info .live span{display:inline-block;width:.7em;height:.7em;border-radius:999px;background:currentColor;animation:playback-pulse .75s ease-out infinite alternate}.playback-info .track{width:100%;height:.55em;border-radius:.15em;overflow:hidden;background:rgb(from var(--color-primary) calc(r*2) calc(g*2) calc(b*2))}.playback-info .inline-track,.playback-info .block-track{margin-top:.8em}.playback-info .progress{height:100%;background:linear-gradient(90deg,rgb(from var(--color-primary) r g b/.82),var(--color-primary));transition:width .22s linear}.playback-info.align-right .details{text-align:right;align-items:flex-end}.playback-info.align-right .live{justify-content:flex-end}.playback-info.horizontal-player .now-playing{flex-direction:row;justify-content:center}.playback-info.horizontal-player .details{flex:1 1 auto;width:min(32rem,100% - var(--cover-shell-width) - .1em);max-width:calc(100% - var(--cover-shell-width) - .1em);box-sizing:border-box;padding-inline-end:var(--cover-room-inline-start)}.playback-info.horizontal-player .cover-shell{--cover-room-inline-start: calc(var(--cover-room-block) * 1.15);--cover-room-inline-end: calc(var(--cover-room-block) * .45)}.playback-info.horizontal-player.align-right .details{padding-inline-start:var(--cover-room-inline-end);padding-inline-end:0}.playback-info.horizontal-player.align-right .cover-shell{--cover-room-inline-start: calc(var(--cover-room-block) * .45);--cover-room-inline-end: calc(var(--cover-room-block) * 1.15)}.playback-info.horizontal-player.align-right .now-playing{flex-direction:row-reverse}.playback-info.vertical-player{align-items:center}.playback-info.vertical-player .now-playing{flex-direction:column;justify-content:center;text-align:center}.playback-info.vertical-player .cover-shell{--cover-size: min(44cqw, calc(var(--host-height, 240px) / 2.25))}.playback-info.vertical-player .details{width:100%;align-items:center;text-align:center}.playback-info.vertical-player .artist,.playback-info.vertical-player .title,.playback-info.vertical-player .album,.playback-info.vertical-player .live{text-align:center}.playback-info.vertical-player .live{justify-content:center}.playback-info.vertical-player.align-right .details,.playback-info.vertical-player.align-right .artist,.playback-info.vertical-player.align-right .title,.playback-info.vertical-player.align-right .album,.playback-info.vertical-player.align-right .live{text-align:center}.playback-info.vertical-player.align-right .live{justify-content:center}.playback-info .now-playing{transition:opacity .25s ease,filter .25s ease}.playback-info .now-playing.is-leaving{opacity:0;filter:blur(3px)}@keyframes playback-scroll-fade{0%,10%{transform:translate(0);opacity:1}70%,80%{transform:translate(var(--scroll-amount, -100px));opacity:1}85%{transform:translate(var(--scroll-amount, -100px));opacity:0}85.01%{transform:translate(0);opacity:0}to{transform:translate(0);opacity:1}}@keyframes playback-pulse{0%{opacity:.55;transform:scale(.86)}to{opacity:1;transform:scale(1)}}", O = ye(be, { template: ve, styles: ke }), we = O, Se = { DisplayDuckWidget: O, Widget: we };
export {
  O as DisplayDuckWidget,
  we as Widget,
  Se as default
};
