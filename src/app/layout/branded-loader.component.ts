import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable } from 'rxjs';

import { DataService } from '../core/services/data.service';
import { AppIdentity } from '../core/models/app-config.model';

@Component({
  selector: 'app-branded-loader',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="branded-loader" [class.compact-loader]="compact" role="status" aria-live="polite">
      <div class="logo-ring-wrap">
        <div class="logo-halo"></div>
        <div class="logo-ring"></div>
        <img
          [src]="getLogoUrl(identity$ | async)"
          (error)="onLogoError($event)"
          alt="App Logo"
          class="brand-logo-img" />
      </div>

      <p class="loader-caption" *ngIf="message">{{ message }}</p>

      <div class="brand-dots" aria-hidden="true">
        <span class="brand-dot"></span>
        <span class="brand-dot"></span>
        <span class="brand-dot"></span>
      </div>
    </div>
  `,
  styles: [`
    .branded-loader {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 40px 16px;
      text-align: center;
      position: relative;
      z-index: 2;
    }

    .branded-loader.compact-loader {
      padding: 20px 12px;
      gap: 8px;
    }

    .logo-ring-wrap {
      position: relative;
      width: 68px;
      height: 68px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .compact-loader .logo-ring-wrap {
      width: 52px;
      height: 52px;
    }

    .logo-halo {
      position: absolute;
      inset: -6px;
      border-radius: 50%;
      border: 2px solid rgba(var(--ion-color-secondary-rgb, 212, 175, 55), 0.35);
      animation: ppLoaderPulse 1.6s ease-in-out infinite;
    }

    .logo-ring {
      position: absolute;
      inset: 0;
      border-radius: 50%;
      border: 2.5px solid var(--ion-color-secondary, #D4AF37);
      border-top-color: var(--ion-color-primary, #8B2635);
      animation: ppLoaderSpin 1.25s linear infinite;
    }

    .brand-logo-img {
      width: 50px;
      height: 50px;
      border-radius: 50%;
      object-fit: contain;
      background: var(--ion-background-color, #fffdf9);
      padding: 4px;
    }

    .compact-loader .brand-logo-img {
      width: 38px;
      height: 38px;
      padding: 3px;
    }

    .loader-caption {
      margin: 0;
      font-size: 0.9rem;
      font-weight: 600;
      color: var(--ion-color-medium, #6e4f42);
    }

    .compact-loader .loader-caption {
      font-size: 0.82rem;
    }

    .brand-dots {
      display: flex;
      gap: 6px;
    }

    .brand-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--ion-color-primary, #8B2635);
      animation: ppLoaderDot 1.2s ease-in-out infinite;
    }

    .brand-dot:nth-child(2) {
      animation-delay: 0.2s;
    }

    .brand-dot:nth-child(3) {
      animation-delay: 0.4s;
    }

    @keyframes ppLoaderSpin {
      to {
        transform: rotate(360deg);
      }
    }

    @keyframes ppLoaderPulse {
      0%, 100% {
        transform: scale(1);
        opacity: 0.85;
      }
      50% {
        transform: scale(1.1);
        opacity: 0.35;
      }
    }

    @keyframes ppLoaderDot {
      0%, 80%, 100% {
        opacity: 0.25;
        transform: scale(0.85);
      }
      40% {
        opacity: 1;
        transform: scale(1.15);
      }
    }
  `]
})
export class BrandedLoaderComponent {
  @Input() message = '';
  @Input() compact = false;

  private dataService = inject(DataService);
  public identity$: Observable<AppIdentity> = this.dataService.identity$;
  private readonly fallbackLogo = 'assets/images/logo.png';

  public getLogoUrl(identity: AppIdentity | null): string {
    if (identity?.logoUrl) {
      return this.dataService.resolveMediaUrl(identity.logoUrl);
    }
    return this.fallbackLogo;
  }

  public onLogoError(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (img && !img.src.endsWith(this.fallbackLogo)) {
      img.src = this.fallbackLogo;
    }
  }
}
