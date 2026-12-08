const ae = () => typeof crypto < "u" && typeof crypto.randomUUID == "function" ? crypto.randomUUID() : `req-${Date.now()}-${Math.random().toString(36).slice(2)}`;
class ie {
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
    const i = ae(), o = { kind: "request", id: i, method: e, params: t };
    return new Promise((s, d) => {
      this.pending.set(i, { resolve: s, reject: d }), self.postMessage(o);
    });
  }
  emit(e, t) {
    const i = { kind: "event", method: e, params: t };
    self.postMessage(i);
  }
  subscribe(e, t) {
    let i = this.subscribers.get(e);
    return i || (i = /* @__PURE__ */ new Set(), this.subscribers.set(e, i)), i.add(t), () => {
      i?.delete(t);
    };
  }
  handleResponse(e) {
    const t = this.pending.get(e.id);
    t && (this.pending.delete(e.id), e.ok ? t.resolve(e.result) : t.reject(new Error(e.error ?? "RPC call failed.")));
  }
  handlePush(e) {
    const t = this.subscribers.get(e.channel);
    if (t?.size)
      for (const i of [...t])
        i(e.payload);
  }
}
let A = null;
const z = () => (A || (A = new ie()), A), re = (a) => String(a ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;"), L = /* @__PURE__ */ new Set(), I = (a, e) => {
  try {
    return a.run(e);
  } catch (t) {
    return L.has(a.source) || (L.add(a.source), console.warn(`[DisplayDuck] Template expression failed: {{ ${a.source} }}`, t)), "";
  }
}, R = (a, e) => {
  let t = "";
  for (const i of a) {
    if (i.type === "text") {
      t += i.value;
      continue;
    }
    if (i.type === "expr") {
      t += re(I(i, e));
      continue;
    }
    if (i.type === "if") {
      I(i, e) && (t += R(i.children, e));
      continue;
    }
    const o = I(i, e);
    if (Array.isArray(o))
      for (const s of o) {
        const d = Object.create(e);
        d.__item = s, t += R(i.children, d);
      }
  }
  return t;
}, oe = (a, e) => R(a, e), ne = (a) => {
  if (typeof a != "function")
    return !1;
  const e = a;
  return e._isSignal === !0 && typeof e.set == "function" && typeof e.subscribe == "function";
}, U = (a) => {
  let e = a;
  const t = /* @__PURE__ */ new Set(), i = (() => e);
  return i._isSignal = !0, i.set = (o) => {
    if (!Object.is(e, o)) {
      e = o;
      for (const s of t)
        s(e);
    }
  }, i.update = (o) => {
    i.set(o(e));
  }, i.subscribe = (o) => (t.add(o), () => t.delete(o)), i;
}, se = /* @__PURE__ */ new Set([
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
    if (!se.has(e))
      try {
        delete a[e];
      } catch {
      }
};
le();
const ce = (a, e) => {
  const t = [];
  for (const i of Object.keys(a)) {
    const o = a[i];
    ne(o) && t.push(o.subscribe(() => e()));
  }
  return () => {
    for (const i of t)
      i();
  };
}, de = (a, e) => new Proxy(
  { payload: e },
  {
    get(t, i) {
      if (typeof i != "string")
        return;
      if (i in t)
        return t[i];
      const o = a[i];
      return typeof o == "function" ? o.bind(a) : o;
    },
    has(t, i) {
      return typeof i != "string" ? !1 : i in t || i in a;
    }
  }
), q = "{{ASSETS}}", pe = /\{\{pack-install-path\}\}\/([^"')\s]+)/g, W = (a, e) => {
  const t = e.trim().replace(/^\.\/+/, "").replace(/^\/+/, "");
  return !a || !t ? e : `${a.replace(/\/+$/, "")}/${t}`;
}, _ = (a, e) => {
  if (!e)
    return a;
  let t = a;
  return t.includes(q) && (t = t.replaceAll(q, e)), t.replace(pe, (i, o) => W(e, o));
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
  on(e, t, i) {
    return this._onRegister(e, t, i);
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
  let i = null, o = {}, s = {}, d = "", h = [], b = [], u = !1, m = !1, v = () => {
  };
  const x = /* @__PURE__ */ new Map();
  let N = null;
  const j = (r, n, l) => {
    let p = x.get(r);
    p || (p = /* @__PURE__ */ new Map(), x.set(r, p));
    let y = p.get(n);
    return y || (y = /* @__PURE__ */ new Set(), p.set(n, y), t.emit("on.register", { eventName: r, selector: n })), y.add(l), N ??= t.subscribe("dom-event", (T) => {
      const g = T, k = x.get(g.eventName)?.get(g.selector);
      if (k)
        for (const te of [...k])
          te(g);
    }), () => {
      y?.delete(l);
    };
  }, P = /* @__PURE__ */ new Set();
  let E = null;
  const V = (r) => (P.add(r), E ??= t.subscribe("resize", (n) => {
    const l = n;
    for (const p of [...P])
      p(l);
  }), () => {
    P.delete(r);
  }), $ = {
    fetch: (r) => t.call("network.fetch", { url: r }),
    fetchAsDataUrl: (r) => t.call("network.fetchAsDataUrl", { url: r }),
    checkIframeEmbeddable: (r) => t.call("app.checkIframeEmbeddable", { url: r }),
    request: (r, n) => t.call("network.request", {
      url: r,
      method: n?.method ?? "GET",
      headers: n?.headers,
      body: n?.body
    })
  }, B = {
    get: (r) => t.call("storage.get", { key: r }),
    set: (r, n) => t.call("storage.set", { key: r, value: n }),
    remove: (r) => t.call("storage.remove", { key: r })
  }, S = /* @__PURE__ */ new Map();
  let D = null;
  const K = {
    playHls: (r) => t.call("media.playHls", { url: r }),
    stop: () => t.call("media.stop"),
    setVolume: (r) => t.call("media.setVolume", { volume: r }),
    setMuted: (r) => t.call("media.setMuted", { muted: r }),
    on: (r, n) => {
      let l = S.get(r);
      return l || (l = /* @__PURE__ */ new Set(), S.set(r, l)), l.add(n), D ??= t.subscribe("media-event", (p) => {
        const { eventName: y, detail: T } = p, g = S.get(y);
        if (g)
          for (const k of [...g])
            k(T);
      }), () => {
        l?.delete(n);
      };
    }
  }, G = {
    listDevices: (r) => t.call("audio.listDevices", { vendor: r }),
    setVolume: (r, n, l) => t.call("audio.setVolume", { vendor: r, deviceId: n, volumePercent: l }),
    setMuted: (r, n, l) => t.call("audio.setMuted", { vendor: r, deviceId: n, muted: l })
  };
  let H = null, f = null;
  const J = {
    subscribe: (r, n) => (f = n, H ??= t.subscribe("metrics-update", (l) => {
      f?.(l);
    }), t.call("metrics.subscribe", { intervalMs: r }), () => {
      f = null, t.call("metrics.unsubscribe").catch(() => {
      });
    })
  }, X = {
    has: (r) => h.includes(r),
    get requested() {
      return b;
    }
  }, Q = {
    setLoading: (r) => t.emit("app.setLoading", { loading: r }),
    focusView: () => t.call("app.focusView"),
    setRequireFocus: (r) => t.call("app.setRequireFocus", { required: r }),
    isViewFocused: () => t.call("app.isViewFocused"),
    switchView: (r) => t.call("app.switchView", { viewNumber: r })
  }, Y = {
    query: (r) => new he(t, r)
  }, Z = {
    resolve: (r) => W(d, r)
  }, M = () => {
    if (u = !1, !i || m)
      return;
    const r = de(i, o), n = _(oe(e.template, r), d), l = _(e.styles, d);
    t.emit("render", { html: n, styles: l }), i.afterRender?.();
  }, ee = () => {
    u || m || (u = !0, queueMicrotask(() => {
      !m && u && M();
    }));
  };
  t.subscribe("init", (r) => {
    const n = r;
    o = n.payload ?? {}, s = n.config ?? {}, d = n.assetsBaseUrl ?? "", h = n.grantedPermissions ?? [], b = n.requestedPermissions ?? [], i = new a(), i._attach({
      dom: Y,
      assets: Z,
      network: $,
      media: K,
      audio: G,
      metrics: J,
      storage: B,
      permissions: X,
      app: Q,
      getConfig: () => s,
      getPayload: () => o,
      onRegister: j,
      onResizeRegister: V
    }), v = ce(i, ee), i.onInit?.(), M();
  }), t.subscribe("payload-update", (r) => {
    const n = r;
    o = n.payload ?? {}, s = n.config ?? {}, i?.onUpdate?.(o), M();
  }), t.subscribe("destroy", () => {
    m = !0, u = !1, v(), N?.(), E?.(), D?.(), H?.(), f && (f = null, t.call("metrics.unsubscribe").catch(() => {
    })), i?.onDestroy?.();
  }), t.emit("ready");
}, me = async () => {
  const a = await z().call("media.getNowPlaying");
  return F(a);
}, ge = (a) => z().subscribe("now-playing", (e) => {
  a(F(e));
}), F = (a) => {
  if (!a)
    return {
      metadata: null,
      playback: null
    };
  const e = Number.isFinite(a.duration) ? a.duration ?? void 0 : void 0, t = fe(a.status), i = {
    title: a.title,
    artist: typeof a.artist == "string" ? a.artist : void 0,
    album: typeof a.album == "string" ? a.album : void 0,
    artworkUrl: typeof a.artworkUrl == "string" ? a.artworkUrl : void 0,
    artworkData: typeof a.artworkData == "string" ? a.artworkData : void 0,
    duration: e
  }, o = Number.isFinite(a.playbackRate) && a.playbackRate != null ? a.playbackRate : t === "playing" ? 1 : 0, s = !Number.isFinite(e) || (e ?? 0) <= 0, d = a.canSeek === !1, h = a.isLivestream === !0, b = /(chrome|msedge|firefox|brave|opera|vivaldi|arc)/i.test(a.app ?? ""), u = /\blive\b|🔴|\[live\]|\(live\)/i.test(a.title ?? ""), m = (e ?? 0) >= 10800, v = b && t === "playing" && (u || m);
  return {
    app: typeof a.app == "string" ? a.app : void 0,
    metadata: i,
    playback: {
      status: t,
      position: Number.isFinite(a.elapsedTime) && a.elapsedTime != null ? a.elapsedTime : 0,
      shuffle: !1,
      repeatMode: "none",
      playbackRate: o,
      isLivestream: h || s || d || v,
      canNext: a.canNext ?? void 0,
      canPrevious: a.canPrevious ?? void 0,
      canPlay: a.canPlay ?? void 0,
      canPause: a.canPause ?? void 0,
      canSeek: a.canSeek ?? void 0
    }
  };
}, fe = (a) => {
  switch ((a ?? "").toLowerCase()) {
    case "playing":
      return "playing";
    case "stopped":
      return "stopped";
    default:
      return "paused";
  }
}, C = () => ({
  metadata: null,
  playback: null
}), w = (a) => ({
  app: a.app,
  metadata: a.metadata ? { ...a.metadata } : null,
  playback: a.playback ? { ...a.playback } : null
});
let be = class extends ue {
  constructor() {
    super(...arguments), this.currentMedia = C(), this.unsubscribeNowPlaying = null, this.unsubscribeResize = null, this.tickerId = null, this.animationTimeoutId = null, this.inactiveHideTimerId = null, this.pendingInactiveMedia = null, this.lastNowPlayingKey = "", this.lastTickAt = 0, this.playbackAnchorAtMs = 0, this.playbackAnchorPosition = 0, this.pendingNowPlayingAnimation = !1, this.inactiveHideDelayMs = 5e3, this.verticalLayoutTolerancePx = 2, this.mediaState = U(C()), this.playerStyleClassState = U("horizontal-player");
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
    this.updateProgressElement(), this.applyNowPlayingAnimation(), this.checkTextOverflow();
  }
  onDestroy() {
    this.unsubscribeNowPlaying && (this.unsubscribeNowPlaying(), this.unsubscribeNowPlaying = null), this.unsubscribeResize && (this.unsubscribeResize(), this.unsubscribeResize = null), this.tickerId && (clearInterval(this.tickerId), this.tickerId = null), this.animationTimeoutId && (clearTimeout(this.animationTimeoutId), this.animationTimeoutId = null), this.inactiveHideTimerId && (clearTimeout(this.inactiveHideTimerId), this.inactiveHideTimerId = null);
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
    const i = t / e * 100;
    return Math.max(0, Math.min(100, Math.round(i * 100) / 100));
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
      this.applyMedia(await me()), this.unsubscribeNowPlaying = ge((e) => {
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
    this.inactiveHideTimerId && (clearTimeout(this.inactiveHideTimerId), this.inactiveHideTimerId = null), this.pendingInactiveMedia = null;
    const t = this.buildNowPlayingKey(e);
    t !== this.lastNowPlayingKey && (this.lastNowPlayingKey = t, t && (this.pendingNowPlayingAnimation = !0));
    const o = performance.now(), s = e.playback;
    if (s) {
      const d = Number.isFinite(s.position) ? s.position : 0, h = this.clampPositionToDuration(d, e);
      e = {
        ...e,
        playback: {
          ...s,
          position: h
        }
      }, this.playbackAnchorAtMs = o, this.playbackAnchorPosition = h;
    } else
      this.playbackAnchorAtMs = o, this.playbackAnchorPosition = 0;
    this.currentMedia = w(e), this.syncMediaState(), this.updateProgressElement();
  }
  scheduleInactiveHide(e) {
    if (this.pendingInactiveMedia = e, !this.currentMedia.metadata) {
      this.currentMedia = w(e), this.syncMediaState();
      return;
    }
    this.inactiveHideTimerId || (this.inactiveHideTimerId = setTimeout(() => {
      this.inactiveHideTimerId = null, this.lastNowPlayingKey = "", this.playbackAnchorAtMs = performance.now(), this.playbackAnchorPosition = 0, this.currentMedia = w(this.pendingInactiveMedia ?? C()), this.pendingInactiveMedia = null, this.syncMediaState(), this.updateProgressElement();
    }, this.inactiveHideDelayMs));
  }
  startProgressTicker(e = 250) {
    this.lastTickAt = performance.now(), this.tickerId = setInterval(() => {
      const t = performance.now(), i = (t - this.lastTickAt) / 1e3;
      this.lastTickAt = t, this.tickProgress(i);
    }, e);
  }
  tickProgress(e) {
    if (e <= 0)
      return;
    const t = this.currentMedia.playback;
    if (!t || t.status !== "playing" || (t.playbackRate ?? 0) <= 0)
      return;
    const i = this.derivedPosition(performance.now(), this.currentMedia);
    if (i == null)
      return;
    const o = this.clampPositionToDuration(i, this.currentMedia);
    Math.abs(o - t.position) < 0.05 || (this.currentMedia = {
      ...this.currentMedia,
      playback: {
        ...t,
        position: o
      }
    }, this.updateProgressElement());
  }
  derivedPosition(e, t) {
    const i = t.playback;
    if (!i)
      return null;
    const o = i.playbackRate ?? 0;
    if (o <= 0)
      return i.position ?? 0;
    if (this.playbackAnchorAtMs <= 0)
      return this.playbackAnchorAtMs = e, this.playbackAnchorPosition = i.position ?? 0, this.playbackAnchorPosition;
    const s = (e - this.playbackAnchorAtMs) / 1e3;
    return !Number.isFinite(s) || s < 0 ? i.position ?? 0 : (this.playbackAnchorPosition ?? 0) + s * o;
  }
  clampPositionToDuration(e, t) {
    const i = Number.isFinite(e) ? Math.max(0, e) : 0, o = t.metadata?.duration ?? 0;
    return Number.isFinite(o) && o > 0 ? Math.min(o, i) : i;
  }
  buildNowPlayingKey(e) {
    const t = e.metadata;
    return t ? [
      t.title ?? "",
      t.artist ?? "",
      t.album ?? "",
      t.artworkUrl ?? "",
      t.artworkData ?? ""
    ].join("|") : "";
  }
  updatePlayerSize(e, t) {
    const i = this.resolvePlayerStyleClass(Math.round(e), Math.round(t));
    this.playerStyleClassState() !== i && this.playerStyleClassState.set(i);
  }
  resolvePlayerStyleClass(e, t) {
    const i = this.orientation();
    return i === "horizontal" ? "horizontal-player" : i === "vertical" ? "vertical-player" : e - t > this.verticalLayoutTolerancePx ? "horizontal-player" : "vertical-player";
  }
  applyNowPlayingAnimation() {
    if (!this.pendingNowPlayingAnimation)
      return;
    this.pendingNowPlayingAnimation = !1, this.dom.query('[data-role="now-playing"]').removeClass("now-playing-change"), this.animationTimeoutId && clearTimeout(this.animationTimeoutId), this.animationTimeoutId = setTimeout(() => {
      this.dom.query('[data-role="now-playing"]').addClass("now-playing-change"), this.animationTimeoutId = setTimeout(() => {
        this.dom.query('[data-role="now-playing"]').removeClass("now-playing-change"), this.animationTimeoutId = null;
      }, 420);
    }, 20);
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
    const i = await this.dom.query(e).getRect(), o = i.scrollWidth > i.clientWidth;
    this.dom.query(e).toggleClass("scrolling", o), this.dom.query(`${e} span`).setStyle(
      "--scroll-amount",
      o ? `${i.clientWidth - i.scrollWidth}px` : "0px"
    );
  }
  updateProgressElement() {
    this.dom.query('[data-role="progress"]').setStyle("width", `${this.progressPercent()}%`);
  }
  syncMediaState() {
    const e = this.mediaState();
    this.isRenderableMediaEqual(e, this.currentMedia) || this.mediaState.set(w(this.currentMedia));
  }
  isRenderableMediaEqual(e, t) {
    const i = e.metadata, o = t.metadata;
    return !i && !o ? !0 : !i || !o ? !1 : (e.app ?? "") === (t.app ?? "") && i.title === o.title && (i.artist ?? "") === (o.artist ?? "") && (i.album ?? "") === (o.album ?? "") && (i.artworkUrl ?? "") === (o.artworkUrl ?? "") && (i.artworkData ?? "") === (o.artworkData ?? "") && (i.duration ?? 0) === (o.duration ?? 0) && !!e.playback?.isLivestream == !!t.playback?.isLivestream;
  }
};
const c = (a, e) => e in a ? a : globalThis, ve = [
  { type: "if", source: "showWidget()", run: (a) => c(a, "showWidget").showWidget(), children: [
    { type: "text", value: `
  <div class="` },
    { type: "expr", source: "playerClass()", run: (a) => c(a, "playerClass").playerClass() },
    { type: "text", value: `">
    <div data-role="now-playing" class="now-playing">
      ` },
    { type: "if", source: "!hideCover() && artworkSource()", run: (a) => !c(a, "hideCover").hideCover() && c(a, "artworkSource").artworkSource(), children: [
      { type: "text", value: `
        <div class="cover-shell">
          <div class="backdrop">
            <img src="` },
      { type: "expr", source: "artworkSource()", run: (a) => c(a, "artworkSource").artworkSource() },
      { type: "text", value: `" alt="Album Cover">
          </div>
          <div class="cover">
            <img class="cover-image" src="` },
      { type: "expr", source: "artworkSource()", run: (a) => c(a, "artworkSource").artworkSource() },
      { type: "text", value: `" alt="Album Cover">
          </div>
        </div>
      ` }
    ] },
    { type: "text", value: `

      <div class="details  ` },
    { type: "if", source: "showShadows()", run: (a) => c(a, "showShadows").showShadows(), children: [
      { type: "text", value: "shadows" }
    ] },
    { type: "text", value: `">
        ` },
    { type: "if", source: "hasMetadata()", run: (a) => c(a, "hasMetadata").hasMetadata(), children: [
      { type: "text", value: `
          <div data-role="artist" class="artist">
            <span>` },
      { type: "expr", source: "artistText()", run: (a) => c(a, "artistText").artistText() },
      { type: "text", value: `</span>
          </div>
          <div data-role="title" class="title">
            <span>` },
      { type: "expr", source: "titleText()", run: (a) => c(a, "titleText").titleText() },
      { type: "text", value: `</span>
          </div>
          <div class="album">` },
      { type: "expr", source: "albumText()", run: (a) => c(a, "albumText").albumText() },
      { type: "text", value: `</div>

          ` },
      { type: "if", source: "showLiveIndicator()", run: (a) => c(a, "showLiveIndicator").showLiveIndicator(), children: [
        { type: "text", value: `
            <div class="live">Live <span></span></div>
          ` }
      ] },
      { type: "text", value: `

          ` },
      { type: "if", source: "showHorizontalTrack()", run: (a) => c(a, "showHorizontalTrack").showHorizontalTrack(), children: [
        { type: "text", value: `
            <div class="track inline-track">
              <div data-role="progress" class="progress" style="width: ` },
        { type: "expr", source: "progressPercent()", run: (a) => c(a, "progressPercent").progressPercent() },
        { type: "text", value: `%;"></div>
            </div>
          ` }
      ] },
      { type: "text", value: `
        ` }
    ] },
    { type: "text", value: `

        ` },
    { type: "if", source: "!hasMetadata()", run: (a) => !c(a, "hasMetadata").hasMetadata(), children: [
      { type: "text", value: `
          <div class="title no-metadata"><span>Nothing playing</span></div>
        ` }
    ] },
    { type: "text", value: `
      </div>
    </div>

    ` },
    { type: "if", source: "showVerticalTrack()", run: (a) => c(a, "showVerticalTrack").showVerticalTrack(), children: [
      { type: "text", value: `
      <div class="track block-track">
        <div data-role="progress" class="progress" style="width: ` },
      { type: "expr", source: "progressPercent()", run: (a) => c(a, "progressPercent").progressPercent() },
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
], ke = ".playback-info{display:flex;flex-direction:column;justify-content:center;width:100%;height:100%;color:var(--color-text);overflow:hidden;font-size:clamp(.9rem,var(--host-height, 240px) / 9,1.4rem)}.playback-info .now-playing{display:flex;align-items:center;gap:.1em;width:100%;min-height:0}.playback-info .cover-shell{--cover-size: min(28cqw, calc(var(--host-height, 240px) / 2.5));--cover-blur-padding: clamp(1rem, calc(var(--host-height, 240px) / 9.5), 1.5rem);--cover-glow-room: clamp(.55rem, calc(var(--host-height, 240px) / 16), .9rem);--cover-room-block: calc(var(--cover-blur-padding) + var(--cover-glow-room));--cover-room-inline-start: var(--cover-room-block);--cover-room-inline-end: var(--cover-room-block);--cover-shell-width: min( 100%, calc(var(--cover-size) + var(--cover-room-inline-start) + var(--cover-room-inline-end)) );position:relative;flex:0 0 auto;width:var(--cover-shell-width);height:min(100%,var(--cover-size) + var(--cover-room-block) * 2);box-sizing:border-box;isolation:isolate}.playback-info .cover{position:relative;display:flex;width:calc(100% - var(--cover-room-inline-start) - var(--cover-room-inline-end));height:calc(100% - var(--cover-room-block) * 2);margin-block:var(--cover-room-block);margin-inline-start:var(--cover-room-inline-start);margin-inline-end:var(--cover-room-inline-end);min-width:0;min-height:0;aspect-ratio:1/1;background:rgb(from var(--color-primary) r g b/.12);border-radius:.6em;overflow:hidden;box-sizing:border-box;z-index:2}.playback-info .backdrop{position:absolute;top:var(--cover-room-block);left:var(--cover-room-inline-start);width:calc(100% - var(--cover-room-inline-start) - var(--cover-room-inline-end));height:calc(100% - var(--cover-room-block) * 2);z-index:1;opacity:.92;filter:blur(.65em) saturate(2.1) brightness(1.16);pointer-events:none}.playback-info .backdrop img,.playback-info .cover-image{width:100%;height:100%;border-radius:.6em;object-fit:cover;display:block;box-sizing:border-box}.playback-info .cover-image{border:.18em solid rgb(from var(--color-text) r g b/.14);box-shadow:0 .8em 1.8em #00000038}.playback-info .backdrop img{transform:scale(1.02)}.playback-info .no-cover{display:flex;align-items:center;justify-content:center;width:100%;height:100%;border-radius:.6em;background:radial-gradient(circle at top,rgb(from var(--color-primary) r g b/.35),transparent 65%),linear-gradient(135deg,rgb(from var(--color-primary) r g b/.28),rgb(from var(--color-primary) r g b/.58));border:.18em solid rgb(from var(--color-text) r g b/.14);box-shadow:0 .8em 1.8em #0000002e;box-sizing:border-box}.playback-info .no-cover i{font-size:clamp(2rem,var(--host-width, 320px) / 8,3.4rem);opacity:.92}.playback-info .details{display:flex;flex:1 1 0;min-width:0;flex-direction:column;justify-content:center}.playback-info .details.shadows{filter:drop-shadow(-1px 1px 1px #000000)}.playback-info .artist,.playback-info .title,.playback-info .album,.playback-info .live{width:100%;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-transform:uppercase;line-height:1.05}.playback-info .artist,.playback-info .title{text-overflow:clip}.playback-info .artist span,.playback-info .title span{display:inline-block;opacity:1}.playback-info .artist.scrolling span,.playback-info .title.scrolling span{white-space:nowrap;animation:playback-scroll-fade 10s linear infinite;animation-delay:2s;animation-fill-mode:both;will-change:transform,opacity}.playback-info .artist{opacity:.8;font-size:1.1em;font-weight:300}.playback-info .title{font-size:1.28em;font-weight:700;margin-top:.06em}.playback-info .title.no-metadata{white-space:wrap}.playback-info .album{margin-top:.14em;opacity:.48;font-size:.82em;font-weight:300}.playback-info .live{display:flex;align-items:center;gap:.45em;margin-top:.5em;color:#ff7070;font-size:.82em;font-weight:700}.playback-info .live span{display:inline-block;width:.7em;height:.7em;border-radius:999px;background:currentColor;animation:playback-pulse .75s ease-out infinite alternate}.playback-info .track{width:100%;height:.55em;border-radius:.15em;overflow:hidden;background:rgb(from var(--color-primary) calc(r*2) calc(g*2) calc(b*2))}.playback-info .inline-track,.playback-info .block-track{margin-top:.8em}.playback-info .progress{height:100%;background:linear-gradient(90deg,rgb(from var(--color-primary) r g b/.82),var(--color-primary));transition:width .22s linear}.playback-info.align-right .details{text-align:right;align-items:flex-end}.playback-info.align-right .live{justify-content:flex-end}.playback-info.horizontal-player .now-playing{flex-direction:row;justify-content:center}.playback-info.horizontal-player .details{flex:1 1 auto;width:min(32rem,100% - var(--cover-shell-width) - .1em);max-width:calc(100% - var(--cover-shell-width) - .1em);box-sizing:border-box;padding-inline-end:var(--cover-room-inline-start)}.playback-info.horizontal-player .cover-shell{--cover-room-inline-start: calc(var(--cover-room-block) * 1.15);--cover-room-inline-end: calc(var(--cover-room-block) * .45)}.playback-info.horizontal-player.align-right .details{padding-inline-start:var(--cover-room-inline-end);padding-inline-end:0}.playback-info.horizontal-player.align-right .cover-shell{--cover-room-inline-start: calc(var(--cover-room-block) * .45);--cover-room-inline-end: calc(var(--cover-room-block) * 1.15)}.playback-info.horizontal-player.align-right .now-playing{flex-direction:row-reverse}.playback-info.vertical-player{align-items:center}.playback-info.vertical-player .now-playing{flex-direction:column;justify-content:center;text-align:center}.playback-info.vertical-player .cover-shell{--cover-size: min(44cqw, calc(var(--host-height, 240px) / 2.25))}.playback-info.vertical-player .details{width:100%;align-items:center;text-align:center}.playback-info.vertical-player .artist,.playback-info.vertical-player .title,.playback-info.vertical-player .album,.playback-info.vertical-player .live{text-align:center}.playback-info.vertical-player .live{justify-content:center}.playback-info.vertical-player.align-right .details,.playback-info.vertical-player.align-right .artist,.playback-info.vertical-player.align-right .title,.playback-info.vertical-player.align-right .album,.playback-info.vertical-player.align-right .live{text-align:center}.playback-info.vertical-player.align-right .live{justify-content:center}.playback-info .now-playing.now-playing-change{animation:playback-pop-in .42s ease-out}@keyframes playback-scroll-fade{0%,10%{transform:translate(0);opacity:1}70%,80%{transform:translate(var(--scroll-amount, -100px));opacity:1}85%{transform:translate(var(--scroll-amount, -100px));opacity:0}85.01%{transform:translate(0);opacity:0}to{transform:translate(0);opacity:1}}@keyframes playback-pulse{0%{opacity:.55;transform:scale(.86)}to{opacity:1;transform:scale(1)}}@keyframes playback-pop-in{0%{opacity:0;transform:scale(.96)}to{opacity:1;transform:scale(1)}}", O = ye(be, { template: ve, styles: ke }), we = O, Se = { DisplayDuckWidget: O, Widget: we };
export {
  O as DisplayDuckWidget,
  we as Widget,
  Se as default
};
