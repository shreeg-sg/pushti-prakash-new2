import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {
  IonContent,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  IonButton,
  IonIcon,
  IonSpinner
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { checkmarkCircle, arrowForwardOutline, globeOutline } from 'ionicons/icons';
import { Observable } from 'rxjs';

import { DataService } from '../../core/services/data.service';
import { StorageService } from '../../core/services/storage.service';
import { AuthService } from '../../core/services/auth.service';
import { AppIdentity, SupportedLanguage } from '../../core/models/app-config.model';

@Component({
  selector: 'app-onboarding',
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonButton,
    IonIcon,
    IonSpinner
  ],
  template: `
    <ion-content class="ion-padding onboarding-bg">
      <div class="onboarding-wrapper">
        <!-- 1. Loading State while Remote Config Resolves on Slow Connections -->
        <div class="onboarding-loading-box" *ngIf="isLoadingConfig && !(identity$ | async)">
          <ion-spinner name="crescent" color="primary" class="loading-spinner"></ion-spinner>
          <p class="loading-text">{{ (uiText$ | async)?.['loading_preferences'] || 'Loading preferences...' }}</p>
        </div>

        <!-- 2. Interactive Language Selection Card -->
        <ion-card class="onboarding-card" *ngIf="(identity$ | async) || !isLoadingConfig">
          <!-- Logo Display -->
          <div class="logo-stage" *ngIf="(identity$ | async)?.logoUrl as logo">
            <img [src]="dataService.resolveMediaUrl(logo)" (error)="onLogoError($event)" alt="App Logo" class="welcome-logo" />
          </div>

          <!-- Welcome Header -->
          <ion-card-header class="welcome-header">
            <ion-card-title class="welcome-heading">
              {{
                (uiText$ | async)?.['welcome_title'] ||
                localize((identity$ | async)?.appName) ||
                (identity$ | async)?.defaultAppName ||
                'Welcome'
              }}
            </ion-card-title>
            <ion-card-subtitle class="welcome-subtitle">
              <ion-icon name="globe-outline" class="subtitle-globe-icon"></ion-icon>
              <span class="subtitle-prompt-text">
                {{ (uiText$ | async)?.['select_language_prompt'] || 'Please select your preferred language' }}
              </span>
            </ion-card-subtitle>
          </ion-card-header>

          <ion-card-content>
            <!-- Language List: Pulls from remote with instant local fallback -->
            <div class="language-column">
              <button
                type="button"
                *ngFor="let lang of availableLanguages"
                class="lang-option-btn"
                [class.selected]="selectedLang === lang.code"
                (click)="onSelectLanguage(lang.code)">
                <span class="lang-native-name">{{ lang.name }}</span>
                <ion-icon
                  *ngIf="selectedLang === lang.code"
                  name="checkmark-circle"
                  class="check-icon">
                </ion-icon>
              </button>
            </div>

            <!-- Submit & Continue Button -->
            <ion-button
              expand="block"
              size="large"
              color="primary"
              class="continue-btn ion-margin-top"
              [disabled]="!selectedLang"
              (click)="onContinue()">
              {{ (uiText$ | async)?.['continue_button'] || 'Continue' }}
              <ion-icon slot="end" name="arrow-forward-outline"></ion-icon>
            </ion-button>
          </ion-card-content>
        </ion-card>
      </div>
    </ion-content>
  `,
  styles: [`
    .onboarding-bg {
      --background: var(--ion-background-color, #fffdf9);
    }
    .onboarding-wrapper {
      min-height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: env(safe-area-inset-top, 12px) 0 env(safe-area-inset-bottom, 12px);
    }
    .onboarding-loading-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      color: var(--ion-color-medium);
    }
    .loading-spinner {
      width: 42px;
      height: 42px;
    }
    .loading-text {
      font-size: 0.95rem;
      font-weight: 500;
    }
    .onboarding-card {
      width: 100%;
      max-width: 440px;
      border-radius: 20px;
      padding: 16px 12px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.08);
      background: var(--ion-card-background, #fff8ec);
      border: 1px solid rgba(var(--ion-color-primary-rgb, 139, 38, 53), 0.15);
      text-align: center;
    }
    .logo-stage {
      display: flex;
      justify-content: center;
      margin-top: 12px;
    }
    .welcome-logo {
      width: 96px;
      height: 96px;
      border-radius: 20px;
      object-fit: contain;
      background: #ffffff;
      padding: 8px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);
    }
    .welcome-header {
      text-align: center !important;
      padding-bottom: 8px;
    }
    .welcome-heading {
      font-size: 1.35rem;
      font-weight: 700;
      line-height: 1.45;
      margin-top: 8px;
      color: var(--ion-color-primary, #8B2635);
      text-align: center !important;
    }
    .welcome-subtitle {
      display: inline-flex;
      align-items: flex-start;
      justify-content: center;
      gap: 6px;
      margin-top: 8px;
      font-size: 0.95rem;
      line-height: 1.45;
      text-align: left;
      color: var(--ion-color-medium, #6e4f42);
    }
    .subtitle-globe-icon {
      font-size: 1.1rem;
      margin-top: 3px;
      flex-shrink: 0;
      color: var(--ion-color-primary, #8B2635);
    }
    .subtitle-prompt-text {
      text-align: center;
    }
    .language-column {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      margin: 20px auto;
      max-width: 320px;
      width: 100%;
    }
    .lang-option-btn {
      width: 100%;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      position: relative;
      padding: 14px 40px;
      border-radius: 12px;
      border: 2px solid rgba(var(--ion-color-primary-rgb, 139, 38, 53), 0.2);
      background: #ffffff;
      color: var(--ion-text-color, #2c1810);
      font-size: 1.05rem;
      line-height: 1.4;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.18s ease;
    }
    .lang-option-btn.selected {
      border-color: var(--ion-color-primary, #8B2635);
      background: rgba(var(--ion-color-primary-rgb, 139, 38, 53), 0.1);
      color: var(--ion-color-primary, #8B2635);
      font-weight: 700;
    }
    .check-icon {
      position: absolute;
      right: 14px;
      top: 15px;
      font-size: 1.35rem;
      color: var(--ion-color-primary, #8B2635);
    }
    .continue-btn {
      max-width: 320px;
      margin: 16px auto 0;
      --border-radius: 12px;
      --background: var(--ion-color-primary, #8B2635);
      --background-activated: var(--ion-color-primary-shade, #7a212f);
      --background-focused: var(--ion-color-primary-shade, #7a212f);
      --background-hover: var(--ion-color-primary-tint, #973c49);
      --color: var(--ion-color-primary-contrast, #ffffff);
      font-weight: 700;
      height: 48px;
    }
  `]
})
export class OnboardingPage implements OnInit {
  private router = inject(Router);
  public dataService = inject(DataService);
  private storageService = inject(StorageService);
  private authService = inject(AuthService);

  public identity$: Observable<AppIdentity> = this.dataService.identity$;
  public uiText$: Observable<Record<string, string>> = this.dataService.uiText$;

  public selectedLang = 'hi';
  public isLoadingConfig = true;

  public availableLanguages: SupportedLanguage[] = [
    { code: 'hi', name: 'हिन्दी', ttsLocale: 'hi-IN', isEnabled: true },
    { code: 'gu', name: 'ગુજરાતી', ttsLocale: 'gu-IN', isEnabled: true },
    { code: 'en', name: 'English', ttsLocale: 'en-IN', isEnabled: true }
  ];

  constructor() {
    addIcons({ checkmarkCircle, arrowForwardOutline, globeOutline });
  }

  ngOnInit(): void {
    this.selectedLang = this.storageService.getCurrentLanguageSnapshot() || 'hi';

    this.dataService.enabledLanguages$.subscribe(langs => {
      if (langs && langs.length > 0) {
        this.availableLanguages = langs;
        if (!langs.some(l => l.code === this.selectedLang)) {
          this.selectedLang = langs[0].code;
        }
      }
      this.isLoadingConfig = false;
    });

    setTimeout(() => {
      this.isLoadingConfig = false;
    }, 2000);
  }

  public onSelectLanguage(code: string): void {
    this.selectedLang = code;
    this.storageService.previewLanguage(code);
  }

  public async onContinue(): Promise<void> {
    if (!this.selectedLang) return;
    await this.storageService.completeOnboarding(this.selectedLang);
    await this.authService.isReady();
    if (!this.authService.getAuthConfig()) {
      await Promise.race([
        this.dataService.initialize().catch(() => {}),
        new Promise(resolve => setTimeout(resolve, 3000))
      ]);
    }
    if (this.authService.isLoginRequired() && !this.authService.isLoggedInSnapshot()) {
      await this.router.navigate(['/login'], { replaceUrl: true });
    } else {
      await this.router.navigate(['/dashboard'], { replaceUrl: true });
    }
  }

  private readonly fallbackLogo = 'assets/images/logo.png';

  public onLogoError(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (img && !img.src.endsWith(this.fallbackLogo)) {
      img.src = this.fallbackLogo;
    }
  }

  public localize(mapObj: Record<string, string> | undefined): string {
    return this.dataService.localizeField(mapObj, this.selectedLang);
  }
}