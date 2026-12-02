import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonContent,
  IonButton,
  IonIcon,
  IonRange,
  IonBadge,
  IonSpinner,
  IonSelect,
  IonSelectOption,
  ToastController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  star,
  starOutline,
  play,
  pause,
  volumeHighOutline,
  micOutline,
  playSkipBackOutline,
  playSkipForwardOutline,
  speedometerOutline,
  refreshOutline,
  homeOutline,
  cloudOfflineOutline
} from 'ionicons/icons';
import { Observable, Subscription, combineLatest, firstValueFrom } from 'rxjs';
import { switchMap, map } from 'rxjs/operators';

import { HeaderComponent } from '../../layout/header.component';
import { BrandedLoaderComponent } from '../../layout/branded-loader.component';
import { DataService } from '../../core/services/data.service';
import { StorageService } from '../../core/services/storage.service';
import { TtsService, PlayerState } from '../../core/services/tts.service';
import { Book, Chapter } from '../../core/models/app-config.model';
import { SecurityUtil } from '../../core/utils/security.util';

@Component({
  selector: 'app-reader',
  standalone: true,
  imports: [
    CommonModule,
    HeaderComponent,
    BrandedLoaderComponent,
    IonContent,
    IonButton,
    IonIcon,
    IonRange,
    IonBadge,
    IonSpinner,
    IonSelect,
    IonSelectOption
  ],
  template: `
    <app-header [pageTitle]="activeChapterTitle">
      <ion-button
        headerEndActions
        *ngIf="!isChapterUnavailable"
        (click)="onToggleBookmark()"
        aria-label="Toggle Bookmark">
        <ion-icon
          slot="icon-only"
          [name]="(isBookmarked$ | async) ? 'star' : 'star-outline'"
          [style.color]="(isBookmarked$ | async) ? 'var(--ion-color-secondary, #FFD700)' : 'var(--ion-toolbar-color, #FFFFFF)'">
        </ion-icon>
      </ion-button>
    </app-header>

    <ion-content class="ion-padding reader-transcript-container">
      <div
        class="watermark-overlay"
        *ngIf="watermarkUrl$ | async as wmUrl"
        [style.backgroundImage]="'url(' + wmUrl + ')'"
        aria-hidden="true">
      </div>

      <!-- Borderless Branded Loader while resolving book chapters on deep link (Max 10s Timeout) -->
      <app-branded-loader
        *ngIf="isResolvingBook"
        [message]="(uiText$ | async)?.['loading_text'] || 'Loading sacred text...'">
      </app-branded-loader>

      <!-- Offline / Timeout Error when book chapters fail to load on deep link -->
      <div class="transcript-error" *ngIf="!isResolvingBook && bookLoadFailed">
        <ion-icon name="cloud-offline-outline" class="offline-error-icon"></ion-icon>
        <p class="error-title">{{ (uiText$ | async)?.['offline_title'] || 'No Internet Connection' }}</p>
        <p class="error-msg">{{ (uiText$ | async)?.['offline_hint'] || 'Please check your internet connection and tap below to retry.' }}</p>
        <ion-button fill="outline" color="primary" (click)="retryResolveBook()">
          <ion-icon slot="start" name="refresh-outline"></ion-icon>
          {{ (uiText$ | async)?.['retry_button'] || 'Tap to Retry' }}
        </ion-button>
      </div>

      <!-- Graceful fallback when book/chapter is genuinely hidden or invalid -->
      <div class="transcript-error" *ngIf="!isResolvingBook && !bookLoadFailed && isChapterUnavailable">
        <p class="error-msg">{{ (uiText$ | async)?.['chapter_unavailable'] || 'This chapter is currently unavailable.' }}</p>
        <ion-button fill="outline" color="primary" (click)="goToDashboard()">
          <ion-icon slot="start" name="home-outline"></ion-icon>
          {{ (uiText$ | async)?.['nav_dashboard'] || 'Back to Library' }}
        </ion-button>
      </div>

      <div
        class="reader-body"
        [class.compact-dock-padding]="(playerState$ | async)?.mode === 'idle'"
        *ngIf="!isResolvingBook && !bookLoadFailed && !isChapterUnavailable && activeBook && activeChapter">
        <div class="book-breadcrumb">{{ localize(activeBook.title) }}</div>
        <h1 class="chapter-heading">{{ localize(activeChapter.title) }}</h1>
        <p *ngIf="activeChapter.subtitle" class="chapter-subheading">{{ localize(activeChapter.subtitle) }}</p>

        <!-- 100% Solid Opaque Chapter Header Images -->
        <div class="chapter-images-list" *ngIf="chapterImages.length > 0 && !isLoadingTranscript">
          <div class="chapter-image-wrapper" *ngFor="let imgUrl of chapterImages">
            <img
              [src]="imgUrl"
              alt="Chapter Illustration"
              class="chapter-featured-img"
              loading="lazy"
              (error)="onImageLoadError(imgUrl)" />
          </div>
        </div>

        <!-- Borderless Branded Loader (Max 10s Timeout) -->
        <app-branded-loader
          *ngIf="isLoadingTranscript"
          [message]="(uiText$ | async)?.['loading_text'] || 'Loading sacred text...'">
        </app-branded-loader>

        <!-- Offline / Timeout Error State with Retry -->
        <div class="transcript-error" *ngIf="!isLoadingTranscript && transcriptParagraphs.length === 0">
          <ion-icon name="cloud-offline-outline" class="offline-error-icon"></ion-icon>
          <p class="error-title">{{ (uiText$ | async)?.['offline_title'] || 'No Internet Connection' }}</p>
          <p class="error-msg">{{ (uiText$ | async)?.['offline_hint'] || 'Please check your internet connection and tap below to retry.' }}</p>
          <ion-button fill="outline" color="primary" (click)="retryLoadTranscript(true)">
            <ion-icon slot="start" name="refresh-outline"></ion-icon>
            {{ (uiText$ | async)?.['retry_button'] || 'Tap to Retry' }}
          </ion-button>
        </div>

        <!-- Text Content (Selection, Copy & Context Menu Disabled) -->
        <div
          class="transcript-content"
          *ngIf="!isLoadingTranscript && transcriptParagraphs.length > 0"
          (contextmenu)="$event.preventDefault()"
          (copy)="$event.preventDefault()"
          (cut)="$event.preventDefault()">
          <p
            *ngFor="let paragraph of transcriptParagraphs; let idx = index"
            class="transcript-paragraph"
            [class.active-tts-chunk]="isChunkHighlighted(idx, (playerState$ | async))"
            [innerHTML]="paragraph">
          </p>
        </div>
      </div>
    </ion-content>

    <div class="floating-dock-wrapper" *ngIf="!isResolvingBook && !bookLoadFailed && !isChapterUnavailable && activeChapter && (playerState$ | async) as state">
      <div class="sticky-stepper-bar">
        <ion-button
          fill="solid"
          class="stepper-nav-btn"
          [disabled]="!prevChapterId"
          (click)="goToSiblingChapter(prevChapterId)">
          <ion-icon slot="start" name="play-skip-back-outline"></ion-icon>
          {{ (uiText$ | async)?.['prev_chapter'] || 'Prev Chapter' }}
        </ion-button>

        <ion-button
          fill="solid"
          class="stepper-nav-btn"
          [disabled]="!nextChapterId"
          (click)="goToSiblingChapter(nextChapterId)">
          {{ (uiText$ | async)?.['next_chapter'] || 'Next Chapter' }}
          <ion-icon slot="end" name="play-skip-forward-outline"></ion-icon>
        </ion-button>
      </div>

      <div class="floating-audio-dock" *ngIf="state.mode !== 'idle'">
        <div class="player-meta-row">
          <ion-badge [color]="state.mode === 'audio' ? 'secondary' : 'tertiary'" class="mode-badge">
            <ion-icon [name]="state.mode === 'audio' ? 'volume-high-outline' : 'mic-outline'"></ion-icon>
            <span>
              {{
                state.mode === 'audio'
                  ? ((uiText$ | async)?.['audio_playing_recorded'] || 'Recorded Audio')
                  : ((uiText$ | async)?.['audio_playing_tts'] || 'Text-to-Speech (TTS)')
              }}
            </span>
          </ion-badge>

          <span class="time-counter" *ngIf="state.mode === 'audio'">
            {{ formatSeconds(state.currentTime) }} / {{ formatSeconds(state.duration) }}
          </span>
          <span class="time-counter" *ngIf="state.mode === 'tts'">
            {{ (uiText$ | async)?.['tts_line_label'] || 'Line' }} {{ state.currentTime + 1 }} / {{ state.duration || 1 }}
          </span>
        </div>

        <ion-range
          class="player-scrub-bar"
          [min]="0"
          [max]="state.mode === 'tts' ? Math.max(0, (state.duration || 1) - 1) : (state.duration > 0 ? state.duration : 1)"
          [value]="state.currentTime"
          (ionKnobMoveEnd)="onSeek($event)">
        </ion-range>

        <div class="player-controls-row">
          <div class="speed-picker-wrapper">
            <ion-icon name="speedometer-outline" class="speed-icon"></ion-icon>
            <ion-select
              interface="popover"
              [value]="state.playbackRate"
              (ionChange)="onSpeedSelected($event.detail.value)"
              class="speed-select-popover"
              aria-label="Playback Speed">
              <ion-select-option [value]="0.75">0.75x</ion-select-option>
              <ion-select-option [value]="0.85">0.85x</ion-select-option>
              <ion-select-option [value]="1.0">1.0x</ion-select-option>
              <ion-select-option [value]="1.25">1.25x</ion-select-option>
              <ion-select-option [value]="1.5">1.5x</ion-select-option>
            </ion-select>
          </div>

          <div class="primary-transport">
            <ion-button
              shape="round"
              color="primary"
              class="play-pause-btn"
              [disabled]="state.isLoading"
              (click)="ttsService.togglePlayPause()">
              <ion-spinner *ngIf="state.isLoading" name="crescent"></ion-spinner>
              <ion-icon
                *ngIf="!state.isLoading"
                slot="icon-only"
                [name]="state.isPlaying ? 'pause' : 'play'">
              </ion-icon>
            </ion-button>
          </div>

          <div class="transport-spacer-right"></div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .reader-transcript-container {
      --background: var(--ion-background-color, #fffdf9);
      position: relative;
    }

    .watermark-overlay {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 280px;
      height: 280px;
      background-repeat: no-repeat;
      background-position: center;
      background-size: contain;
      opacity: 0.12;
      pointer-events: none;
      z-index: 0;
    }

    .reader-body {
      max-width: 780px;
      margin: 0 auto;
      padding-bottom: calc(270px + env(safe-area-inset-bottom, 0px));
    }

    .reader-body.compact-dock-padding {
      padding-bottom: calc(96px + env(safe-area-inset-bottom, 0px));
      position: relative;
      z-index: 2;
      -webkit-user-select: none;
      -moz-user-select: none;
      -ms-user-select: none;
      user-select: none;
      -webkit-touch-callout: none;
    }

    .book-breadcrumb {
      font-size: 0.88rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: var(--ion-color-primary);
      margin-bottom: 4px;
    }

    .chapter-heading {
      font-size: 1.45rem;
      font-weight: 800;
      line-height: 1.45;
      margin-top: 0;
      margin-bottom: 6px;
      color: var(--ion-text-color);
    }

    .chapter-subheading {
      font-size: 0.94rem;
      font-weight: 500;
      line-height: 1.45;
      color: var(--ion-color-medium);
      margin-top: 0;
      margin-bottom: 18px;
      border-bottom: 2px solid rgba(var(--ion-color-primary-rgb), 0.15);
      padding-bottom: 10px;
    }

    .chapter-images-list {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 16px;
      margin: 12px auto 24px;
      width: 100%;
      position: relative;
      z-index: 5;
    }

    .chapter-image-wrapper {
      width: 100%;
      display: flex;
      justify-content: center;
      position: relative;
      z-index: 6;
    }

    .chapter-featured-img {
      width: auto;
      max-width: min(100%, 440px);
      max-height: 360px;
      height: auto;
      object-fit: contain;
      border-radius: 16px;
      box-shadow: 0 6px 22px rgba(0, 0, 0, 0.12);
      border: 1px solid rgba(0, 0, 0, 0.08);
      background-color: var(--ion-card-background, #ffffff) !important;
      opacity: 1 !important;
      display: block;
      position: relative;
      z-index: 7;
    }

    .transcript-loading,
    .transcript-error {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 40px 0;
      color: var(--ion-color-medium);
      text-align: center;
    }

    .offline-error-icon {
      font-size: 3rem;
      color: var(--ion-color-primary);
      opacity: 0.85;
      margin-bottom: 8px;
    }

    .error-title {
      margin: 0 0 6px 0;
      font-size: 1.05rem;
      font-weight: 700;
      color: var(--ion-text-color);
    }

    .loading-label,
    .error-msg {
      margin-top: 4px;
      margin-bottom: 14px;
      font-size: 0.92rem;
      font-weight: 500;
      max-width: 340px;
      line-height: 1.45;
    }

    .transcript-paragraph {
      font-size: var(--app-reader-font-size, 1.08rem);
      line-height: var(--app-reader-line-height, 1.65);
      margin-top: 0;
      margin-bottom: 14px;
      padding: 6px 10px;
      border-radius: 8px;
      white-space: pre-line;
      transition: background-color 0.2s ease;
      background: transparent;
      -webkit-user-select: none;
      -moz-user-select: none;
      -ms-user-select: none;
      user-select: none;
      -webkit-touch-callout: none;
    }

    .active-tts-chunk {
      background-color: rgba(var(--ion-color-secondary-rgb), 0.25) !important;
      border-left: 4px solid var(--ion-color-primary);
    }

    .floating-dock-wrapper {
      position: fixed;
      left: 12px;
      right: 12px;
      bottom: calc(16px + env(safe-area-inset-bottom, 0px));
      max-width: 680px;
      margin: 0 auto;
      z-index: 100;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .sticky-stepper-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: var(--ion-card-background, #fff8ec);
      border: 1px solid rgba(var(--ion-color-primary-rgb), 0.2);
      border-radius: 14px;
      padding: 6px 10px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);
    }

    .stepper-nav-btn {
      flex: 1;
      max-width: 48%;
      min-width: 0;
      --border-radius: 10px;
      --background: rgba(var(--ion-color-primary-rgb, 139, 38, 53), 0.12);
      --background-activated: rgba(var(--ion-color-primary-rgb, 139, 38, 53), 0.22);
      --color: var(--ion-color-primary, #8B2635);
      --box-shadow: none;
      font-weight: 700;
      font-size: 0.85rem;
      height: 44px;
    }

    .floating-audio-dock {
      background: var(--ion-card-background, #fff8ec);
      border: 1px solid rgba(var(--ion-color-primary-rgb), 0.22);
      border-radius: 18px;
      padding: 12px 16px 10px;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.15);
    }

    .player-meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .mode-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 12px;
      border-radius: 12px;
      font-size: 0.78rem;
      font-weight: 700;
    }

    .time-counter {
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--ion-color-medium);
      white-space: nowrap;
    }

    .player-scrub-bar {
      --bar-height: 5px;
      --knob-size: 24px;
      padding: 2px 0;
      margin: 2px 0;
    }

    .player-controls-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .speed-picker-wrapper {
      display: flex;
      align-items: center;
      background: rgba(var(--ion-color-primary-rgb), 0.08);
      border-radius: 14px;
      padding: 4px 10px;
      height: 38px;
    }

    .speed-icon {
      font-size: 1.1rem;
      color: var(--ion-color-primary);
      margin-right: 4px;
    }

    .speed-select-popover {
      --padding-start: 2px;
      --padding-end: 2px;
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--ion-color-primary);
    }

    .primary-transport {
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .play-pause-btn {
      width: 52px;
      height: 52px;
      --border-radius: 50%;
    }

    .transport-spacer-right {
      width: 68px;
    }
  `]
})
export class ReaderPage implements OnInit, OnDestroy {
  protected readonly Math = Math;
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toastCtrl = inject(ToastController);
  public dataService = inject(DataService);
  private storageService = inject(StorageService);
  public ttsService = inject(TtsService);

  public playerState$: Observable<PlayerState> = this.ttsService.playerState$;
  public watermarkUrl$: Observable<string> = this.dataService.watermarkUrl$;
  public uiText$: Observable<Record<string, string>> = this.dataService.uiText$;
  public isBookmarked$!: Observable<boolean>;

  public activeBook?: Book;
  public activeChapter?: Chapter;
  public activeChapterTitle = '';
  public transcriptParagraphs: string[] = [];
  public paragraphChunkRanges: Array<{ start: number; end: number }> = [];
  public chapterImages: string[] = [];
  public isLoadingTranscript = false;
  public isResolvingBook = false;
  public bookLoadFailed = false;
  public isChapterUnavailable = false;
  public prevChapterId?: string;
  public nextChapterId?: string;

  private readonly LOADER_TIMEOUT_MS = 10000;
  private currentLang = 'hi';
  private bookId = '';
  private chapterId = '';
  private routeMediaSub?: Subscription;
  private shouldAutoPlayNext = false;
  private loadSequenceId = 0;
  private resolveBookSeq = 0;

  constructor() {
    addIcons({
      star,
      starOutline,
      play,
      pause,
      volumeHighOutline,
      micOutline,
      playSkipBackOutline,
      playSkipForwardOutline,
      speedometerOutline,
      refreshOutline,
      homeOutline,
      cloudOfflineOutline
    });
  }

  ngOnInit(): void {
    this.routeMediaSub = combineLatest([
      this.route.paramMap,
      this.storageService.selectedLanguage$,
      this.dataService.enabledLanguages$
    ])
      .pipe(
        switchMap(([params, lang, enabledLangs]) => {
          this.bookId = params.get('bookId') || '';
          this.chapterId = params.get('chapterId') || '';
          this.currentLang = lang;
          this.isBookmarked$ = this.storageService.isChapterBookmarked$(
            this.bookId,
            this.chapterId
          );

          const langMeta = enabledLangs.find(l => l.code === lang);
          const ttsLocale = langMeta?.ttsLocale || `${lang}-IN`;

          return this.dataService.visibleBooks$.pipe(
            map(books => {
              const book = books.find(b => b.id === this.bookId);
              const chapter = book?.chapters?.find(c => c.id === this.chapterId);
              return { book, chapter, lang, ttsLocale };
            })
          );
        })
      )
      .subscribe(async ({ book, chapter, lang, ttsLocale }) => {
        if (!book) {
          this.isResolvingBook = false;
          this.bookLoadFailed = false;
          this.isChapterUnavailable = true;
          this.activeBook = undefined;
          this.activeChapter = undefined;
          return;
        }

        if (!book.chapters || book.chapters.length === 0) {
          this.isChapterUnavailable = false;
          this.activeBook = book;
          this.activeChapter = undefined;
          if (!this.isResolvingBook && !this.bookLoadFailed) {
            this.resolveBookWithTimeout(book.id, false);
          }
          return;
        }

        this.isResolvingBook = false;
        this.bookLoadFailed = false;

        if (!chapter) {
          this.isChapterUnavailable = true;
          this.activeBook = book;
          this.activeChapter = undefined;
          return;
        }

        this.isChapterUnavailable = false;
        this.activeBook = book;
        this.activeChapter = chapter;
        this.activeChapterTitle = this.dataService.localizeField(chapter.title, lang);

        await this.loadChapterTextAndAudio(book, chapter, lang, ttsLocale, false);
      });
  }

  private async loadChapterTextAndAudio(
    book: Book,
    chapter: Chapter,
    lang: string,
    ttsLocale: string,
    forceRefresh = false
  ): Promise<void> {
    const seq = ++this.loadSequenceId;
    this.isLoadingTranscript = true;

    const timeoutToken = Symbol('timeout');
    let timerId: ReturnType<typeof setTimeout> | undefined;
    let content = { transcript: {} as Record<string, string>, images: chapter.images || [] };
    try {
      const raced = await Promise.race([
        this.dataService.loadChapterContent(book.id, chapter, forceRefresh),
        new Promise<typeof timeoutToken>(resolve => {
          timerId = setTimeout(() => resolve(timeoutToken), this.LOADER_TIMEOUT_MS);
        })
      ]);
      if (raced !== timeoutToken) {
        content = raced;
      }
    } finally {
      if (timerId !== undefined) clearTimeout(timerId);
    }

    // Abort if user switched chapters or language while awaiting remote/disk content
    if (seq !== this.loadSequenceId) return;

    this.isLoadingTranscript = false;

    let rawImages: string[] = [];
    if (content.images && content.images.length > 0) {
      rawImages = content.images;
    } else if (chapter.images && chapter.images.length > 0) {
      rawImages = chapter.images;
    }

    this.chapterImages = rawImages
      .map(img => this.dataService.resolveMediaUrl(img))
      .filter(url => url.length > 0);

    const rawTranscript = this.dataService.localizeField(content.transcript, lang);
    const rawParagraphs = rawTranscript
      .split(/\n\s*\n/g)
      .map(p => p.trim())
      .filter(p => p.length > 0);

    let chunkCursor = 0;
    this.paragraphChunkRanges = rawParagraphs.map(p => {
      const plainPara = this.ttsService.stripHtmlForTts(p);
      const chunksInPara = plainPara
        .replace(/([।॥.!?])\s+/g, '$1\n')
        .split(/\n+/g)
        .map(s => s.trim())
        .filter(s => s.length > 0).length;
      const range = { start: chunkCursor, end: chunkCursor + Math.max(1, chunksInPara) - 1 };
      chunkCursor += Math.max(1, chunksInPara);
      return range;
    });

    this.transcriptParagraphs = rawParagraphs.map(p => SecurityUtil.sanitizeSafeHtml(p));

    const chapters = book.chapters;
    const idx = chapters.findIndex(c => c.id === chapter.id);
    this.prevChapterId = idx > 0 ? chapters[idx - 1].id : undefined;
    this.nextChapterId = idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1].id : undefined;

    const isAudioEnabled = this.dataService.isAudioEnabledSnapshot();
    const isTtsEnabled = this.dataService.isTtsEnabledSnapshot();
    const rawAudioUrl = isAudioEnabled ? this.dataService.localizeField(chapter.audioUrl, lang) : '';
    const resolvedAudioUrl = rawAudioUrl ? this.dataService.resolveMediaUrl(rawAudioUrl) : '';
    const resolvedCoverUrl = this.dataService.resolveMediaUrl(book.coverImageUrl);

    const autoPlay = this.shouldAutoPlayNext;
    this.shouldAutoPlayNext = false;

    await this.ttsService.loadChapterMedia(
      {
        chapterId: chapter.id,
        chapterTitle: this.activeChapterTitle,
        bookTitle: this.dataService.localizeField(book.title, lang),
        coverImageUrl: resolvedCoverUrl,
        langCode: lang,
        ttsLocale,
        audioUrl: resolvedAudioUrl,
        transcript: rawTranscript,
        allowTts: isTtsEnabled
      },
      autoPlay
    );
  }

  public onImageLoadError(failedUrl: string): void {
    console.warn('[ReaderPage] Could not load image from:', failedUrl);
    this.chapterImages = this.chapterImages.filter(url => url !== failedUrl);
  }

  public async retryLoadTranscript(forceRefresh = false): Promise<void> {
    if (this.activeBook && this.activeChapter) {
      const lang = this.currentLang;
      const enabledLangs = await firstValueFrom(this.dataService.enabledLanguages$);
      const langMeta = enabledLangs.find(l => l.code === lang);
      const ttsLocale = langMeta?.ttsLocale || `${lang}-IN`;
      await this.loadChapterTextAndAudio(this.activeBook, this.activeChapter, lang, ttsLocale, forceRefresh);
    }
  }

  public localize(mapObj: Record<string, string> | undefined): string {
    return this.dataService.localizeField(mapObj, this.currentLang);
  }

  public async onToggleBookmark(): Promise<void> {
    if (!this.bookId || !this.chapterId) return;

    const isAdded = await this.storageService.toggleBookmark(this.bookId, this.chapterId);
    const uiText = await firstValueFrom(this.dataService.uiText$);
    const message = isAdded
      ? uiText['bookmark_added'] || 'Added to Bookmarks'
      : uiText['bookmark_removed'] || 'Removed from Bookmarks';

    const toast = await this.toastCtrl.create({
      message,
      duration: 1600,
      position: 'top',
      color: isAdded ? 'success' : 'medium'
    });
    await toast.present();
  }

  public onSeek(event: CustomEvent): void {
    const val = Number(event.detail.value);
    if (!isNaN(val)) {
      this.ttsService.seekTo(val);
    }
  }

  public onSpeedSelected(rate: number): void {
    if (rate) {
      this.ttsService.setPlaybackRate(Number(rate));
    }
  }

  public isChunkHighlighted(paragraphIdx: number, state: PlayerState | null): boolean {
    if (!state || state.mode !== 'tts' || !state.isPlaying) {
      return false;
    }
    const range = this.paragraphChunkRanges[paragraphIdx];
    if (!range) return false;
    return state.activeChunkIndex >= range.start && state.activeChunkIndex <= range.end;
  }

  public async goToSiblingChapter(targetChapterId?: string): Promise<void> {
    if (!targetChapterId || !this.bookId) return;

    const currentState = await firstValueFrom(this.playerState$);
    this.shouldAutoPlayNext = currentState.isPlaying;

    this.router.navigate(['/reader', this.bookId, targetChapterId], { replaceUrl: true });
  }

  public goToDashboard(): void {
    this.router.navigate(['/dashboard'], { replaceUrl: true });
  }

  public formatSeconds(sec: number): string {
    if (!sec || sec < 0) return '0:00';
    const mins = Math.floor(sec / 60);
    const rem = Math.floor(sec % 60);
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  }

  private async resolveBookWithTimeout(bookId: string, forceRefresh: boolean): Promise<void> {
    const seq = ++this.resolveBookSeq;
    this.isResolvingBook = true;
    this.bookLoadFailed = false;

    const timeoutToken = Symbol('timeout');
    let timerId: ReturnType<typeof setTimeout> | undefined;
    try {
      const result = await Promise.race<Chapter[] | typeof timeoutToken>([
        this.dataService.ensureBookChaptersLoaded(bookId, forceRefresh).catch(() => []),
        new Promise<typeof timeoutToken>(resolve => {
          timerId = setTimeout(() => resolve(timeoutToken), this.LOADER_TIMEOUT_MS);
        })
      ]);
      if (seq !== this.resolveBookSeq) return;
      this.isResolvingBook = false;
      if (result === timeoutToken || !Array.isArray(result) || result.length === 0) {
        this.bookLoadFailed = true;
      } else {
        this.bookLoadFailed = false;
      }
    } finally {
      if (timerId !== undefined) clearTimeout(timerId);
    }
  }

  public retryResolveBook(): void {
    if (!this.bookId) return;
    this.resolveBookWithTimeout(this.bookId, true);
  }

  ngOnDestroy(): void {
    this.loadSequenceId++;
    this.resolveBookSeq++;
    this.routeMediaSub?.unsubscribe();
    this.ttsService.stop();
  }
}