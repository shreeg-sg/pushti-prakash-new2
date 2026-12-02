import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  IonItem,
  IonLabel,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonButton,
  IonIcon,
  IonSpinner,
  AlertController
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  personOutline,
  mailOutline,
  callOutline,
  locationOutline,
  idCardOutline,
  logInOutline,
  arrowForwardOutline
} from 'ionicons/icons';
import { Observable, Subscription } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { DataService } from '../../core/services/data.service';
import { StorageService } from '../../core/services/storage.service';
import { AppIdentity, AuthConfig } from '../../core/models/app-config.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardSubtitle,
    IonCardContent,
    IonItem,
    IonLabel,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonButton,
    IonIcon,
    IonSpinner
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private alertCtrl = inject(AlertController);
  public authService = inject(AuthService);
  public dataService = inject(DataService);
  private storageService = inject(StorageService);

  public identity$: Observable<AppIdentity> = this.dataService.identity$;
  public uiText$: Observable<Record<string, string>> = this.dataService.uiText$;

  public authConfig: AuthConfig | null = null;
  public selectedLang = 'en';
  private readonly fallbackLogo = 'assets/images/logo.png';

  public readonly MAX_NAME_LENGTH = this.authService.MAX_NAME_LENGTH;
  public readonly MAX_EMAIL_LENGTH = this.authService.MAX_EMAIL_LENGTH;
  public readonly MAX_MOBILE_LENGTH = this.authService.MAX_MOBILE_LENGTH;
  public readonly MAX_UNIQUE_ID_LENGTH = this.authService.MAX_UNIQUE_ID_LENGTH;

  public readonly stateOptions: string[] = [
    'Andhra Pradesh',
    'Arunachal Pradesh',
    'Assam',
    'Bihar',
    'Chhattisgarh',
    'Goa',
    'Gujarat',
    'Haryana',
    'Himachal Pradesh',
    'Jharkhand',
    'Karnataka',
    'Kerala',
    'Madhya Pradesh',
    'Maharashtra',
    'Manipur',
    'Meghalaya',
    'Mizoram',
    'Nagaland',
    'Odisha',
    'Punjab',
    'Rajasthan',
    'Sikkim',
    'Tamil Nadu',
    'Telangana',
    'Tripura',
    'Uttar Pradesh',
    'Uttarakhand',
    'West Bengal',
    'Andaman and Nicobar Islands',
    'Chandigarh',
    'Dadra and Nagar Haveli and Daman and Diu',
    'Delhi',
    'Jammu and Kashmir',
    'Ladakh',
    'Lakshadweep',
    'Puducherry',
    'Outside India / Other'
  ];

  public name = '';
  public email = '';
  public mobile = '';
  public state = '';
  public uniqueId = '';

  public fieldErrors: {
    name: string;
    email: string;
    mobile: string;
    state: string;
    uniqueId: string;
  } = {
    name: '',
    email: '',
    mobile: '',
    state: '',
    uniqueId: ''
  };

  public isSubmitting = false;
  public errorMessage = '';

  private authCfgSub?: Subscription;
  private langSub?: Subscription;

  constructor() {
    addIcons({
      personOutline,
      mailOutline,
      callOutline,
      locationOutline,
      idCardOutline,
      logInOutline,
      arrowForwardOutline
    });
  }

  async ngOnInit(): Promise<void> {
    await Promise.all([this.storageService.isReady(), this.authService.isReady()]);
    this.selectedLang = this.storageService.getCurrentLanguageSnapshot() || 'en';
    this.authConfig = this.authService.getAuthConfig();

    this.langSub = this.storageService.selectedLanguage$.subscribe(lang => {
      if (lang) this.selectedLang = lang;
    });

    this.authCfgSub = this.dataService.authConfig$.subscribe(cfg => {
      this.authConfig = cfg;
    });

    if (!this.authService.isLoginRequired() || this.authService.isLoggedInSnapshot()) {
      await this.router.navigate(['/dashboard'], { replaceUrl: true });
    }
  }

  public get requireUniqueId(): boolean {
    return this.authConfig?.requireUniqueId === true;
  }

  public get isMobileRequired(): boolean {
    return this.authService.isFieldRequired('mobile', this.authConfig);
  }

  public get isStateRequired(): boolean {
    return this.authService.isFieldRequired('state', this.authConfig);
  }

  public onLogoError(event: Event): void {
    const img = event.target as HTMLImageElement | null;
    if (img && !img.src.endsWith(this.fallbackLogo)) {
      img.src = this.fallbackLogo;
    }
  }

  public getUniqueIdLabel(uiText: Record<string, string> | null): string {
    const custom = this.dataService.localizeField(this.authConfig?.uniqueIdLabel, this.selectedLang);
    if (custom) return custom;
    return uiText?.['login_unique_id_label'] || 'Roll Number / Unique ID';
  }

  public clearFieldError(field: 'name' | 'email' | 'mobile' | 'state' | 'uniqueId'): void {
    this.fieldErrors[field] = '';
    this.errorMessage = '';
  }

  public validateField(
    field: 'name' | 'email' | 'mobile' | 'state' | 'uniqueId',
    uiText: Record<string, string> | null
  ): boolean {
    if (field === 'name') {
      const cleanName = this.name.trim();
      if (!cleanName) {
        this.fieldErrors.name = uiText?.['login_err_name'] || 'Please enter your full name.';
        return false;
      }
      if (cleanName.length > this.MAX_NAME_LENGTH) {
        this.fieldErrors.name =
          uiText?.['login_err_name_max'] || `Full name must be ${this.MAX_NAME_LENGTH} characters or less.`;
        return false;
      }
      this.fieldErrors.name = '';
      return true;
    }

    if (field === 'email') {
      const cleanEmail = this.email.trim();
      if (!this.authService.isValidEmail(cleanEmail)) {
        this.fieldErrors.email = uiText?.['login_err_email'] || 'Please enter a valid email address.';
        return false;
      }
      this.fieldErrors.email = '';
      return true;
    }

    if (field === 'mobile') {
      const cleanMobile = this.mobile.trim();
      if (!cleanMobile && !this.isMobileRequired) {
        this.fieldErrors.mobile = '';
        return true;
      }
      if (!this.authService.isValidMobile(cleanMobile)) {
        this.fieldErrors.mobile =
          uiText?.['login_err_mobile'] || 'Please enter a valid 6 to 15 digit mobile number.';
        return false;
      }
      this.fieldErrors.mobile = '';
      return true;
    }

    if (field === 'state') {
      const cleanState = this.state.trim();
      if (!cleanState && !this.isStateRequired) {
        this.fieldErrors.state = '';
        return true;
      }
      if (!cleanState) {
        this.fieldErrors.state = uiText?.['login_err_state'] || 'Please select your state.';
        return false;
      }
      this.fieldErrors.state = '';
      return true;
    }

    if (field === 'uniqueId') {
      const cleanUniqueId = this.uniqueId.trim();
      if (!cleanUniqueId || cleanUniqueId.length > this.MAX_UNIQUE_ID_LENGTH) {
        this.fieldErrors.uniqueId =
          uiText?.['login_err_unique_id_required'] || `Please enter ${this.getUniqueIdLabel(uiText)}.`;
        return false;
      }
      this.fieldErrors.uniqueId = '';
      return true;
    }

    return true;
  }

  public async onSubmit(uiText: Record<string, string> | null): Promise<void> {
    this.errorMessage = '';
    this.fieldErrors = { name: '', email: '', mobile: '', state: '', uniqueId: '' };

    if (this.requireUniqueId) {
      // College / Org mode: ONLY Unique ID and Email are captured and mandatory
      const uidOk = this.validateField('uniqueId', uiText);
      const emailOk = this.validateField('email', uiText);
      if (!uidOk || !emailOk) {
        this.errorMessage = this.fieldErrors.uniqueId || this.fieldErrors.email;
        return;
      }
    } else {
      // Temple / Open mode: Name & Email mandatory; Mobile & State follow auth_config.json
      const nameOk = this.validateField('name', uiText);
      const emailOk = this.validateField('email', uiText);
      const mobileOk = this.validateField('mobile', uiText);
      const stateOk = this.validateField('state', uiText);
      if (!nameOk || !emailOk || !mobileOk || !stateOk) {
        this.errorMessage =
          this.fieldErrors.name ||
          this.fieldErrors.email ||
          this.fieldErrors.mobile ||
          this.fieldErrors.state;
        return;
      }
    }

    await this.performLogin(false, uiText);
  }

  private async performLogin(replaceExisting: boolean, uiText: Record<string, string> | null): Promise<void> {
    this.isSubmitting = true;
    this.errorMessage = '';

    try {
      const res = await this.authService.login(
        this.requireUniqueId
          ? {
              email: this.email,
              uniqueId: this.uniqueId
            }
          : {
              name: this.name,
              email: this.email,
              mobile: this.mobile,
              state: this.state
            },
        replaceExisting
      );

      if (res.success) {
        await this.router.navigate(['/dashboard'], { replaceUrl: true });
        return;
      }

      if (res.requiresConfirmation && !replaceExisting) {
        this.isSubmitting = false;
        await this.showTerminateOtherSessionsAlert(uiText);
        return;
      }

      this.errorMessage = this.resolveLocalizedError(res.errorCode, res.message, uiText);
    } finally {
      this.isSubmitting = false;
    }
  }

  private resolveLocalizedError(
    errorCode: string | undefined,
    fallbackMsg: string | undefined,
    uiText: Record<string, string> | null
  ): string {
    if (errorCode === 'INVALID_UNIQUE_ID') {
      return (
        uiText?.['login_err_invalid_unique_id'] ||
        'Invalid Unique ID or Email. Please verify with your organization.'
      );
    }
    if (errorCode === 'UNIQUE_ID_REQUIRED') {
      return uiText?.['login_err_unique_id_required'] || `Please enter ${this.getUniqueIdLabel(uiText)}.`;
    }
    if (errorCode === 'NETWORK_ERROR') {
      return (
        uiText?.['login_err_network'] ||
        'Unable to reach server. Please check your internet connection and try again.'
      );
    }
    return uiText?.['login_err_generic'] || fallbackMsg || 'Unable to login. Please verify your details.';
  }

  private async showTerminateOtherSessionsAlert(uiText: Record<string, string> | null): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: uiText?.['login_other_device_title'] || 'Active Session Found',
      message: uiText?.['login_other_device_message'] || 'Your login session will terminate on other devices.',
      backdropDismiss: false,
      buttons: [
        {
          text: uiText?.['cancel_button'] || 'Cancel',
          role: 'cancel'
        },
        {
          text: uiText?.['ok_button'] || 'OK',
          handler: () => {
            this.performLogin(true, uiText);
          }
        }
      ]
    });

    await alert.present();
  }

  ngOnDestroy(): void {
    this.authCfgSub?.unsubscribe();
    this.langSub?.unsubscribe();
  }
}
