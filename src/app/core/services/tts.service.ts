import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor, PluginListenerHandle } from '@capacitor/core';

export type PlaybackMode = 'audio' | 'tts' | 'idle';

export interface PlayerState {
  mode: PlaybackMode;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  activeChunkIndex: number;
  activeChunkText?: string;
}

export interface ChapterMediaMetadata {
  chapterId: string;
  chapterTitle?: string;
  bookTitle?: string;
  coverImageUrl?: string;
  langCode: string;
  ttsLocale: string;
  audioUrl: string;
  transcript: string;
  allowTts?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class TtsService implements OnDestroy {
  private readonly audioElement: HTMLAudioElement = new Audio();
  private ttsChunks: string[] = [];
  private currentChunkIndex = 0;
  private activeTtsLocale = 'hi-IN';
  private isTtsCancelled = false;
  private activeMetadata?: ChapterMediaMetadata;
  private currentPlayableUrl = '';
  private wakeLockSentinel: any = null;
  private missingAudioUrls = new Set<string>();
  private allowTtsFallback = true;

  private stateSubject = new BehaviorSubject<PlayerState>({
    mode: 'idle',
    isPlaying: false,
    isLoading: false,
    currentTime: 0,
    duration: 0,
    playbackRate: 1.0,
    activeChunkIndex: 0
  });

  public readonly playerState$: Observable<PlayerState> = this.stateSubject.asObservable();

  constructor(private ngZone: NgZone) {
    this.audioElement.preload = 'auto';
    this.attachAudioListeners();
  }

  private attachAudioListeners(): void {
    const audio = this.audioElement;

    const onMediaReady = () => {
      this.ngZone.run(() => {
        const dur = isFinite(audio.duration) && audio.duration > 0 ? Math.floor(audio.duration) : 0;
        this.patchState({ isLoading: false, duration: dur });
      });
    };

    audio.addEventListener('loadedmetadata', onMediaReady);
    audio.addEventListener('canplay', onMediaReady);
    audio.addEventListener('loadeddata', onMediaReady);

    audio.addEventListener('timeupdate', () => {
      this.ngZone.run(() => {
        this.patchState({ currentTime: Math.floor(audio.currentTime) });
      });
    });

    audio.addEventListener('ended', () => {
      this.ngZone.run(() => {
        this.patchState({ isPlaying: false, currentTime: 0 });
        this.releaseScreenWakeLock();
      });
    });

    audio.addEventListener('error', () => {
      this.ngZone.run(() => {
        console.warn(`[TtsService] Audio file unavailable (${this.currentPlayableUrl}). Seamlessly switching to TTS mode.`);
        this.switchToTtsFallback();
      });
    });
  }

  public async loadChapterMedia(params: ChapterMediaMetadata, autoPlay = false): Promise<void> {
    const wasPlaying = this.stateSubject.value.isPlaying || autoPlay;
    await this.stop();

    this.activeMetadata = params;
    this.allowTtsFallback = params.allowTts !== false;
    const cleanAudioUrl = (params.audioUrl || '').trim();
    this.activeTtsLocale = params.ttsLocale || this.mapLangToLocale(params.langCode);
    this.ttsChunks = this.allowTtsFallback ? this.splitTranscriptIntoChunks(params.transcript || '') : [];
    this.currentChunkIndex = 0;

    if (cleanAudioUrl.length > 0) {
      await this.setupRecordedAudio(params.chapterId, params.langCode, cleanAudioUrl, wasPlaying);
    } else if (this.allowTtsFallback) {
      this.patchState({
        mode: 'tts',
        isPlaying: false,
        isLoading: false,
        currentTime: 0,
        duration: this.ttsChunks.length,
        activeChunkIndex: 0,
        activeChunkText: this.ttsChunks[0] || ''
      });
      if (wasPlaying) {
        await this.playTtsFromCurrentChunk();
      }
    } else {
      this.patchState({
        mode: 'idle',
        isPlaying: false,
        isLoading: false,
        currentTime: 0,
        duration: 0,
        activeChunkIndex: 0,
        activeChunkText: ''
      });
    }
  }

  private async setupRecordedAudio(
    chapterId: string,
    langCode: string,
    remoteUrl: string,
    autoPlay: boolean
  ): Promise<void> {
    if (this.missingAudioUrls.has(remoteUrl)) {
      if (!this.allowTtsFallback) {
        this.patchState({
          mode: 'idle',
          isPlaying: false,
          isLoading: false,
          currentTime: 0,
          duration: 0,
          activeChunkIndex: 0,
          activeChunkText: ''
        });
        return;
      }
      this.patchState({
        mode: 'tts',
        isPlaying: false,
        isLoading: false,
        currentTime: 0,
        duration: this.ttsChunks.length,
        activeChunkIndex: 0,
        activeChunkText: this.ttsChunks[0] || ''
      });
      if (autoPlay) {
        await this.playTtsFromCurrentChunk();
      }
      return;
    }

    this.patchState({
      mode: 'audio',
      isLoading: true,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      activeChunkIndex: 0
    });

    const playableUrl = await this.resolveOfflineOrRemoteAudioUrl(chapterId, langCode, remoteUrl);
    const isLocalCachedFile = playableUrl !== remoteUrl || playableUrl.includes('/_capacitor_file_/');

    // Verify remote URL exists before attaching to HTMLAudioElement to prevent 404 hangs
    // Skip HEAD probe when playing a locally cached file from device storage
    if (!isLocalCachedFile && playableUrl.startsWith('https://')) {
      try {
        const probe = await fetch(playableUrl, { method: 'HEAD' });
        if (!probe.ok) {
          if (probe.status === 404) {
            this.missingAudioUrls.add(remoteUrl);
          }
          this.patchState({ isPlaying: autoPlay });
          this.switchToTtsFallback();
          return;
        }
      } catch {
        // Offline or network error: let HTMLAudioElement try local cache or trigger error fallback
      }
    }

    this.currentPlayableUrl = playableUrl;

    this.audioElement.src = playableUrl;
    this.audioElement.playbackRate = this.stateSubject.value.playbackRate;
    this.audioElement.load();
    this.updateMediaSessionMetadata();

    if (autoPlay) {
      this.requestScreenWakeLock().catch(() => {});
      try {
        await this.audioElement.play();
        this.patchState({ isPlaying: true, isLoading: false });
      } catch (err) {
        this.patchState({ isPlaying: false, isLoading: false });
      }
    } else {
      setTimeout(() => {
        if (this.stateSubject.value.isLoading) {
          this.patchState({ isLoading: false });
        }
      }, 1200);
    }
  }

  public async togglePlayPause(): Promise<void> {
    if (this.stateSubject.value.isPlaying) {
      await this.pause();
    } else {
      await this.play();
    }
  }

  public async play(): Promise<void> {
    const state = this.stateSubject.value;
    this.requestScreenWakeLock().catch(() => {});
    this.updateMediaSessionMetadata();

    if (state.mode === 'audio') {
      try {
        this.audioElement.playbackRate = state.playbackRate;
        await this.audioElement.play();
        this.patchState({ isPlaying: true, isLoading: false });
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          this.switchToTtsFallback();
        }
      }
      return;
    }

    if (state.mode === 'tts') {
      await this.playTtsFromCurrentChunk();
    }
  }

  public async pause(): Promise<void> {
    this.releaseScreenWakeLock();

    if (this.stateSubject.value.mode === 'audio') {
      this.audioElement.pause();
      this.patchState({ isPlaying: false });
      return;
    }

    if (this.stateSubject.value.mode === 'tts') {
      this.isTtsCancelled = true;
      await this.stopNativeTtsEngine();
      this.patchState({ isPlaying: false });
    }
  }

  public async stop(): Promise<void> {
    this.isTtsCancelled = true;
    this.releaseScreenWakeLock();

    this.audioElement.pause();
    this.audioElement.currentTime = 0;
    await this.stopNativeTtsEngine();
    this.currentChunkIndex = 0;

    this.patchState({
      isPlaying: false,
      isLoading: false,
      currentTime: 0,
      activeChunkIndex: 0,
      activeChunkText: this.ttsChunks[0] || ''
    });
  }

  public async seekTo(value: number): Promise<void> {
    const state = this.stateSubject.value;

    if (state.mode === 'audio') {
      this.audioElement.currentTime = Math.min(Math.max(0, value), state.duration);
      this.patchState({ currentTime: Math.floor(this.audioElement.currentTime) });
      return;
    }

    if (state.mode === 'tts') {
      const targetIndex = Math.min(
        Math.max(0, Math.floor(value)),
        Math.max(0, this.ttsChunks.length - 1)
      );
      const wasPlaying = state.isPlaying;
      this.isTtsCancelled = true;
      await this.stopNativeTtsEngine();

      this.currentChunkIndex = targetIndex;
      this.patchState({
        currentTime: targetIndex,
        activeChunkIndex: targetIndex,
        activeChunkText: this.ttsChunks[targetIndex] || ''
      });

      if (wasPlaying) {
        await this.playTtsFromCurrentChunk();
      }
    }
  }

  public async setPlaybackRate(rate: number): Promise<void> {
    this.patchState({ playbackRate: rate });
    this.audioElement.playbackRate = rate;

    if (this.stateSubject.value.mode === 'tts' && this.stateSubject.value.isPlaying) {
      this.isTtsCancelled = true;
      await this.stopNativeTtsEngine();
      await this.playTtsFromCurrentChunk();
    }
  }

  private switchToTtsFallback(): void {
    const wasIntendedToPlay = this.stateSubject.value.isPlaying;
    this.audioElement.pause();

    if (!this.allowTtsFallback) {
      this.releaseScreenWakeLock();
      this.patchState({
        mode: 'idle',
        isLoading: false,
        isPlaying: false,
        currentTime: 0,
        duration: 0,
        activeChunkIndex: 0,
        activeChunkText: ''
      });
      return;
    }

    this.patchState({
      mode: 'tts',
      isLoading: false,
      isPlaying: wasIntendedToPlay,
      currentTime: this.currentChunkIndex,
      duration: this.ttsChunks.length,
      activeChunkIndex: this.currentChunkIndex,
      activeChunkText: this.ttsChunks[this.currentChunkIndex] || ''
    });

    if (wasIntendedToPlay) {
      this.playTtsFromCurrentChunk();
    }
  }

  private async playTtsFromCurrentChunk(): Promise<void> {
    if (this.ttsChunks.length === 0) return;

    this.isTtsCancelled = false;
    this.patchState({ mode: 'tts', isPlaying: true });

    while (this.currentChunkIndex < this.ttsChunks.length && !this.isTtsCancelled) {
      const chunkText = this.ttsChunks[this.currentChunkIndex];
      const chunkIdx = this.currentChunkIndex;

      this.ngZone.run(() => {
        this.patchState({
          currentTime: chunkIdx,
          activeChunkIndex: chunkIdx,
          activeChunkText: chunkText
        });
      });

      try {
        await this.speakChunk(chunkText, this.activeTtsLocale, this.stateSubject.value.playbackRate);
        if (!this.isTtsCancelled) {
          this.currentChunkIndex++;
        }
      } catch (err) {
        if (!this.isTtsCancelled) {
          this.currentChunkIndex++;
        }
      }
    }

    if (!this.isTtsCancelled && this.currentChunkIndex >= this.ttsChunks.length) {
      this.currentChunkIndex = 0;
      this.ngZone.run(() => {
        this.patchState({
          isPlaying: false,
          currentTime: 0,
          activeChunkIndex: 0,
          activeChunkText: this.ttsChunks[0] || ''
        });
        this.releaseScreenWakeLock();
      });
    }
  }

  private speakChunk(text: string, lang: string, rate: number): Promise<void> {
    return new Promise(async (resolve) => {
      if (Capacitor.isNativePlatform()) {
        try {
          await TextToSpeech.speak({
            text,
            lang,
            rate,
            pitch: 1.0,
            volume: 1.0,
            category: 'playback'
          });
          resolve();
          return;
        } catch {
          const shortLang = lang.split('-')[0];
          try {
            await TextToSpeech.speak({ text, lang: shortLang, rate, pitch: 1.0, volume: 1.0 });
            resolve();
            return;
          } catch {
            resolve();
            return;
          }
        }
      }

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.resume();

        let settled = false;
        const finish = () => {
          if (!settled) {
            settled = true;
            clearTimeout(watchdog);
            resolve();
          }
        };

        // Issue #19: Prevent infinite hang if mobile browser drops speechSynthesis.onend
        const estimatedMs = Math.max(12000, Math.ceil((text.length * 160) / Math.max(0.5, rate)));
        const watchdog = setTimeout(() => {
          try { window.speechSynthesis.cancel(); } catch {}
          finish();
        }, estimatedMs);

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        utterance.rate = rate;

        utterance.onend = () => finish();
        utterance.onerror = () => finish();

        window.speechSynthesis.speak(utterance);
        return;
      }

      resolve();
    });
  }

  private async resolveOfflineOrRemoteAudioUrl(
    chapterId: string,
    langCode: string,
    remoteUrl: string
  ): Promise<string> {
    if (!Capacitor.isNativePlatform()) {
      return remoteUrl;
    }

    const safeChapterId = (chapterId || 'ch').replace(/[^a-zA-Z0-9_-]/g, '');
    const safeLang = (langCode || 'hi').replace(/[^a-zA-Z0-9_-]/g, '');

    // Issue #18: Include ?v= query version in cache key so updated MP3s invalidate stale disk cache
    let versionTag = '1';
    try {
      const parsed = new URL(remoteUrl);
      const v = parsed.searchParams.get('v');
      if (v) versionTag = v.replace(/[^a-zA-Z0-9_-]/g, '');
    } catch {}

    const filePath = `audio_cache/${safeChapterId}_${safeLang}_v${versionTag}.mp3`;
    try {
      const stat = await Filesystem.stat({ path: filePath, directory: Directory.Data });
      if (stat.uri && stat.size && stat.size > 1000) {
        return Capacitor.convertFileSrc(stat.uri);
      }
    } catch {
      this.cleanupOldAudioVersions(safeChapterId, safeLang, filePath).catch(() => {});
      this.cacheAudioInBackground(filePath, remoteUrl);
    }
    return remoteUrl;
  }

  private async cleanupOldAudioVersions(chapterId: string, langCode: string, keepPath: string): Promise<void> {
    try {
      const dir = await Filesystem.readdir({ path: 'audio_cache', directory: Directory.Data });
      const prefix = `${chapterId}_${langCode}_`;
      for (const file of dir.files) {
        const name = typeof file === 'string' ? file : file.name;
        if (name.startsWith(prefix) && `audio_cache/${name}` !== keepPath) {
          await Filesystem.deleteFile({ path: `audio_cache/${name}`, directory: Directory.Data }).catch(() => {});
        }
      }
    } catch {}
  }

  private async stopNativeTtsEngine(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      try {
        await TextToSpeech.stop();
      } catch {}
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  /**
   * Strips HTML formatting tags (<b>, <strong>, <i>, <span>, <br>, etc.) and decodes HTML entities
   * so TTS speaks only clean plain text while the Reader displays formatted HTML.
   */
  public stripHtmlForTts(raw: string): string {
    if (!raw || typeof raw !== 'string') return '';
    const withBreaks = raw
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n');

    if (typeof DOMParser !== 'undefined') {
      try {
        const doc = new DOMParser().parseFromString(withBreaks, 'text/html');
        return (doc.body.textContent || '').replace(/\u00A0/g, ' ');
      } catch {}
    }

    return withBreaks
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>');
  }

  private splitTranscriptIntoChunks(transcript: string): string[] {
    const plainText = this.stripHtmlForTts(transcript);
    return plainText
      .replace(/([।॥.!?])\s+/g, '$1\n')
      .split(/\n+/g)
      .map(s => s.trim())
      .filter(s => s.length > 0);
  }

  private mapLangToLocale(langCode: string): string {
    const map: Record<string, string> = {
      hi: 'hi-IN',
      gu: 'gu-IN',
      mr: 'mr-IN',
      en: 'en-IN'
    };
    return map[langCode] || 'hi-IN';
  }

  private async cacheAudioInBackground(filePath: string, remoteUrl: string): Promise<void> {
    try {
      if (!remoteUrl.startsWith('https://')) return;
      await Filesystem.downloadFile({
        path: filePath,
        directory: Directory.Data,
        url: remoteUrl,
        recursive: true
      });
    } catch {}
  }

  private updateMediaSessionMetadata(): void {
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator && this.activeMetadata) {
      try {
        const meta = this.activeMetadata;
        (navigator as any).mediaSession.metadata = new (window as any).MediaMetadata({
          title: meta.chapterTitle || 'Sacred Recitation',
          artist: meta.bookTitle || 'Audio Reader',
          artwork: meta.coverImageUrl ? [{ src: meta.coverImageUrl }] : []
        });
        (navigator as any).mediaSession.setActionHandler('play', () => this.play());
        (navigator as any).mediaSession.setActionHandler('pause', () => this.pause());
      } catch {}
    }
  }

  private async requestScreenWakeLock(): Promise<void> {
    if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
      try {
        this.wakeLockSentinel = await (navigator as any).wakeLock.request('screen');
        this.wakeLockSentinel.addEventListener('release', () => {
          this.wakeLockSentinel = null;
        });
      } catch {}
    }
  }

  private releaseScreenWakeLock(): void {
    if (this.wakeLockSentinel) {
      try {
        this.wakeLockSentinel.release();
      } catch {}
      this.wakeLockSentinel = null;
    }
  }

  private patchState(partial: Partial<PlayerState>): void {
    this.stateSubject.next({
      ...this.stateSubject.value,
      ...partial
    });
  }

  ngOnDestroy(): void {
    this.stop();
  }
}