import { signal, Widget, type WidgetConfigValues } from '@displayduck/base';
import {
  getSystemNowPlaying,
  subscribeToSystemNowPlaying,
  type SystemNowPlayingMedia,
} from '@displayduck/media';

type PlayerStyleClass = 'horizontal-player' | 'vertical-player';
type Orientation = 'auto' | 'horizontal' | 'vertical';

type PlaybackInfoConfig = WidgetConfigValues & {
  orientation?: string;
  hideCover?: boolean;
  autoHide?: boolean;
  rightAlign?: boolean;
  scrollText?: boolean;
  shadow?: boolean;
};

const createEmptyMedia = (): SystemNowPlayingMedia => ({
  metadata: null,
  playback: null,
});

const cloneMedia = (media: SystemNowPlayingMedia): SystemNowPlayingMedia => ({
  app: media.app,
  metadata: media.metadata ? { ...media.metadata } : null,
  playback: media.playback ? { ...media.playback } : null,
});

export class DisplayDuckWidget extends Widget<PlaybackInfoConfig> {
  private currentMedia = createEmptyMedia();
  private unsubscribeNowPlaying: (() => void) | null = null;
  private unsubscribeResize: (() => void) | null = null;
  private tickerId: ReturnType<typeof setInterval> | null = null;
  private animationTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private inactiveHideTimerId: ReturnType<typeof setTimeout> | null = null;
  private pendingInactiveMedia: SystemNowPlayingMedia | null = null;
  private lastNowPlayingKey = '';
  private lastTickAt = 0;
  private playbackAnchorAtMs = 0;
  private playbackAnchorPosition = 0;
  private pendingNowPlayingAnimation = false;
  private readonly inactiveHideDelayMs = 5000;
  private readonly verticalLayoutTolerancePx = 2;
  private readonly mediaState = signal<SystemNowPlayingMedia>(createEmptyMedia());
  private readonly playerStyleClassState = signal<PlayerStyleClass>('horizontal-player');

  public onInit(): void {
    this.unsubscribeResize = this.onResize((size) => {
      this.updatePlayerSize(size.width, size.height);
      void this.checkTextOverflow();
      this.updateProgressElement();
    });
    this.startProgressTicker();
    void this.initializeMedia();
  }

  public onUpdate(): void {
    void this.checkTextOverflow();
    this.updateProgressElement();
  }

  public afterRender(): void {
    this.updateProgressElement();
    this.applyNowPlayingAnimation();
    void this.checkTextOverflow();
  }

  public onDestroy(): void {
    if (this.unsubscribeNowPlaying) {
      this.unsubscribeNowPlaying();
      this.unsubscribeNowPlaying = null;
    }
    if (this.unsubscribeResize) {
      this.unsubscribeResize();
      this.unsubscribeResize = null;
    }
    if (this.tickerId) {
      clearInterval(this.tickerId);
      this.tickerId = null;
    }
    if (this.animationTimeoutId) {
      clearTimeout(this.animationTimeoutId);
      this.animationTimeoutId = null;
    }
    if (this.inactiveHideTimerId) {
      clearTimeout(this.inactiveHideTimerId);
      this.inactiveHideTimerId = null;
    }
  }

  public showWidget(): boolean {
    return !this.autoHide() || this.hasMetadata();
  }

  public playerClass(): string {
    return `playback-info ${this.playerStyleClass()}${this.rightAlign() ? ' align-right' : ''}`;
  }

  public playerStyleClass(): PlayerStyleClass {
    return this.playerStyleClassState();
  }

  public hideCover(): boolean {
    return this.booleanConfig('hideCover', false);
  }

  // Reserve the cover's space for the whole track, also while its artwork is still missing.
  public showCover(): boolean {
    return !this.hideCover() && this.hasMetadata();
  }

  public hasMetadata(): boolean {
    return Boolean(this.nowPlaying().metadata);
  }

  public artistText(): string {
    return this.nowPlaying().metadata?.artist?.trim() || '';
  }

  public titleText(): string {
    return this.nowPlaying().metadata?.title?.trim() || '';
  }

  public albumText(): string {
    return this.nowPlaying().metadata?.album?.trim() || '';
  }

  public artworkSource(): string {
    const metadata = this.nowPlaying().metadata;
    if (!metadata) {
      return '';
    }

    const artworkData = metadata.artworkData?.trim() ?? '';
    if (artworkData) {
      return artworkData.startsWith('data:')
        ? artworkData
        : `data:image/jpeg;base64,${artworkData}`;
    }

    return metadata.artworkUrl?.trim() ?? '';
  }

  public showLiveIndicator(): boolean {
    return Boolean(this.nowPlaying().playback?.isLivestream);
  }

  public showHorizontalTrack(): boolean {
    return this.hasMetadata()
      && !this.showLiveIndicator()
      && this.playerStyleClass() === 'horizontal-player';
  }

  public showVerticalTrack(): boolean {
    return this.hasMetadata()
      && !this.showLiveIndicator()
      && this.playerStyleClass() === 'vertical-player';
  }

  public progressPercent(): number {
    const duration = this.currentMedia.metadata?.duration ?? 0;
    const position = this.currentMedia.playback?.position ?? 0;

    if (!Number.isFinite(duration) || duration <= 0) {
      return 0;
    }

    const rawPercent = (position / duration) * 100;
    return Math.max(0, Math.min(100, Math.round(rawPercent * 100) / 100));
  }

  public showShadows(): boolean {
    return this.booleanConfig('shadow', false);
  }

  // Not `media()`: the widget runtime assigns its media API to `this.media`, which would shadow it.
  private nowPlaying(): SystemNowPlayingMedia {
    return this.mediaState();
  }

  private autoHide(): boolean {
    return this.booleanConfig('autoHide', false);
  }

  private rightAlign(): boolean {
    return this.booleanConfig('rightAlign', false);
  }

  private scrollText(): boolean {
    return this.booleanConfig('scrollText', false);
  }

  private orientation(): Orientation {
    const value = String(this.configValue('orientation', 'auto')).trim().toLowerCase();
    return value === 'horizontal' || value === 'vertical' ? value : 'auto';
  }

  private configValue<T>(key: string, fallback: T): T {
    return (this.config as Record<string, unknown>)[key] as T ?? fallback;
  }

  private booleanConfig(key: string, fallback: boolean): boolean {
    return this.configValue<boolean>(key, fallback) === true;
  }

  private async initializeMedia(): Promise<void> {
    try {
      this.applyMedia(await getSystemNowPlaying());
      this.unsubscribeNowPlaying = subscribeToSystemNowPlaying((media) => {
        this.applyMedia(media);
      });
    } catch (error) {
      console.error('Failed to initialize Playback Info widget', error);
    }
  }

  private applyMedia(media: SystemNowPlayingMedia): void {
    if (!media.metadata) {
      this.scheduleInactiveHide(media);
      return;
    }

    if (this.inactiveHideTimerId) {
      clearTimeout(this.inactiveHideTimerId);
      this.inactiveHideTimerId = null;
    }
    this.pendingInactiveMedia = null;

    media = this.keepTrackArtwork(media);
    const nowPlayingKey = this.buildNowPlayingKey(media);
    const nowPlayingChanged = nowPlayingKey !== this.lastNowPlayingKey;
    if (nowPlayingChanged) {
      this.lastNowPlayingKey = nowPlayingKey;
      if (nowPlayingKey) {
        this.pendingNowPlayingAnimation = true;
      }
    }

    const nowMs = performance.now();
    const nextPlayback = media.playback;

    if (nextPlayback) {
      const incomingPos = Number.isFinite(nextPlayback.position) ? nextPlayback.position : 0;
      const acceptedPos = this.clampPositionToDuration(incomingPos, media);

      media = {
        ...media,
        playback: {
          ...nextPlayback,
          position: acceptedPos,
        },
      };

      this.playbackAnchorAtMs = nowMs;
      this.playbackAnchorPosition = acceptedPos;
    } else {
      this.playbackAnchorAtMs = nowMs;
      this.playbackAnchorPosition = 0;
    }

    this.currentMedia = cloneMedia(media);
    this.syncMediaState();
    this.updateProgressElement();
  }

  private scheduleInactiveHide(media: SystemNowPlayingMedia): void {
    this.pendingInactiveMedia = media;

    if (!this.currentMedia.metadata) {
      this.currentMedia = cloneMedia(media);
      this.syncMediaState();
      return;
    }

    if (this.inactiveHideTimerId) {
      return;
    }

    this.inactiveHideTimerId = setTimeout(() => {
      this.inactiveHideTimerId = null;
      this.lastNowPlayingKey = '';
      this.playbackAnchorAtMs = performance.now();
      this.playbackAnchorPosition = 0;
      this.currentMedia = cloneMedia(this.pendingInactiveMedia ?? createEmptyMedia());
      this.pendingInactiveMedia = null;
      this.syncMediaState();
      this.updateProgressElement();
    }, this.inactiveHideDelayMs);
  }

  private startProgressTicker(intervalMs = 250): void {
    this.lastTickAt = performance.now();
    this.tickerId = setInterval(() => {
      const now = performance.now();
      const deltaSeconds = (now - this.lastTickAt) / 1000;
      this.lastTickAt = now;
      this.tickProgress(deltaSeconds);
    }, intervalMs);
  }

  private tickProgress(deltaSeconds: number): void {
    if (deltaSeconds <= 0) {
      return;
    }

    const playback = this.currentMedia.playback;
    if (!playback || playback.status !== 'playing' || (playback.playbackRate ?? 0) <= 0) {
      return;
    }

    const nextPosition = this.derivedPosition(performance.now(), this.currentMedia);
    if (nextPosition == null) {
      return;
    }

    const clampedPosition = this.clampPositionToDuration(nextPosition, this.currentMedia);

    if (Math.abs(clampedPosition - playback.position) < 0.05) {
      return;
    }

    this.currentMedia = {
      ...this.currentMedia,
      playback: {
        ...playback,
        position: clampedPosition,
      },
    };
    this.updateProgressElement();
  }

  private derivedPosition(nowMs: number, media: SystemNowPlayingMedia): number | null {
    const playback = media.playback;
    if (!playback) {
      return null;
    }

    const rate = playback.playbackRate ?? 0;
    if (rate <= 0) {
      return playback.position ?? 0;
    }

    if (this.playbackAnchorAtMs <= 0) {
      this.playbackAnchorAtMs = nowMs;
      this.playbackAnchorPosition = playback.position ?? 0;
      return this.playbackAnchorPosition;
    }

    const deltaSeconds = (nowMs - this.playbackAnchorAtMs) / 1000;
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) {
      return playback.position ?? 0;
    }

    return (this.playbackAnchorPosition ?? 0) + deltaSeconds * rate;
  }

  private clampPositionToDuration(position: number, media: SystemNowPlayingMedia): number {
    const safePosition = Number.isFinite(position) ? Math.max(0, position) : 0;
    const duration = media.metadata?.duration ?? 0;
    return Number.isFinite(duration) && duration > 0
      ? Math.min(duration, safePosition)
      : safePosition;
  }

  private buildNowPlayingKey(media: SystemNowPlayingMedia): string {
    const metadata = media.metadata;
    if (!metadata) {
      return '';
    }

    return [
      metadata.title ?? '',
      metadata.artist ?? '',
      metadata.album ?? '',
    ].join('|');
  }

  // Players often send an update without artwork mid-track; keep the cover of the same track instead of dropping it.
  private keepTrackArtwork(media: SystemNowPlayingMedia): SystemNowPlayingMedia {
    const next = media.metadata;
    const previous = this.currentMedia.metadata;
    if (!next || !previous || next.artworkData?.trim() || next.artworkUrl?.trim()) {
      return media;
    }
    if (this.buildNowPlayingKey(media) !== this.buildNowPlayingKey(this.currentMedia)) {
      return media;
    }
    return {
      ...media,
      metadata: { ...next, artworkData: previous.artworkData, artworkUrl: previous.artworkUrl },
    };
  }

  private updatePlayerSize(width: number, height: number): void {
    const nextClass = this.resolvePlayerStyleClass(Math.round(width), Math.round(height));
    if (this.playerStyleClassState() !== nextClass) {
      this.playerStyleClassState.set(nextClass);
    }
  }

  private resolvePlayerStyleClass(width: number, height: number): PlayerStyleClass {
    const orientation = this.orientation();
    if (orientation === 'horizontal') {
      return 'horizontal-player';
    }
    if (orientation === 'vertical') {
      return 'vertical-player';
    }

    return width - height > this.verticalLayoutTolerancePx
      ? 'horizontal-player'
      : 'vertical-player';
  }

  private applyNowPlayingAnimation(): void {
    if (!this.pendingNowPlayingAnimation) {
      return;
    }
    this.pendingNowPlayingAnimation = false;

    const element = this.dom.query('[data-role="now-playing"]');
    element.removeClass('now-playing-change');

    if (this.animationTimeoutId) {
      clearTimeout(this.animationTimeoutId);
    }
    // A worker can't force a synchronous reflow between the remove and the
    // add the way the old ctx-era code did (void element
    // .getBoundingClientRect() between two live DOM writes) -- dom-proxy
    // writes are fire-and-forget postMessage sends, not synchronous calls.
    // A short deferred re-add gives the host a real event-loop turn (and a
    // paint) between the two, which is enough in practice to restart the
    // CSS animation.
    this.animationTimeoutId = setTimeout(() => {
      this.dom.query('[data-role="now-playing"]').addClass('now-playing-change');
      this.animationTimeoutId = setTimeout(() => {
        this.dom.query('[data-role="now-playing"]').removeClass('now-playing-change');
        this.animationTimeoutId = null;
      }, 420);
    }, 20);
  }

  private async checkTextOverflow(): Promise<void> {
    await Promise.all([
      this.updateOverflowState('[data-role="artist"]'),
      this.updateOverflowState('[data-role="title"]'),
    ]);
  }

  private async updateOverflowState(selector: string): Promise<void> {
    const enableScrolling = this.scrollText();
    if (!enableScrolling) {
      this.dom.query(selector).removeClass('scrolling');
      return;
    }

    const rect = await this.dom.query(selector).getRect();
    const isOverflowing = rect.scrollWidth > rect.clientWidth;
    this.dom.query(selector).toggleClass('scrolling', isOverflowing);
    // No removeStyle primitive in the dom-proxy API -- 0px reads as "no
    // scroll" to the CSS the same way an absent custom property would.
    this.dom.query(`${selector} span`).setStyle(
      '--scroll-amount',
      isOverflowing ? `${rect.clientWidth - rect.scrollWidth}px` : '0px',
    );
  }

  private updateProgressElement(): void {
    this.dom.query('[data-role="progress"]').setStyle('width', `${this.progressPercent()}%`);
  }

  private syncMediaState(): void {
    const currentState = this.mediaState();
    if (this.isRenderableMediaEqual(currentState, this.currentMedia)) {
      return;
    }

    this.mediaState.set(cloneMedia(this.currentMedia));
  }

  private isRenderableMediaEqual(
    left: SystemNowPlayingMedia,
    right: SystemNowPlayingMedia
  ): boolean {
    const leftMetadata = left.metadata;
    const rightMetadata = right.metadata;

    if (!leftMetadata && !rightMetadata) {
      return true;
    }

    if (!leftMetadata || !rightMetadata) {
      return false;
    }

    return (
      (left.app ?? '') === (right.app ?? '')
      && leftMetadata.title === rightMetadata.title
      && (leftMetadata.artist ?? '') === (rightMetadata.artist ?? '')
      && (leftMetadata.album ?? '') === (rightMetadata.album ?? '')
      && (leftMetadata.artworkUrl ?? '') === (rightMetadata.artworkUrl ?? '')
      && (leftMetadata.artworkData ?? '') === (rightMetadata.artworkData ?? '')
      && (leftMetadata.duration ?? 0) === (rightMetadata.duration ?? 0)
      && Boolean(left.playback?.isLivestream) === Boolean(right.playback?.isLivestream)
    );
  }
}
