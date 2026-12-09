import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';

import { ApiService } from '../shared/api.service';
import { AuthService } from './auth.service';
import { extractErrorMessage } from '../admin/http-error.util';

function passwordStrength(pw: string): { label: string; score: number } {
  if (!pw) return { label: '', score: 0 };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 1) return { label: 'Weak', score: 1 };
  if (score === 2) return { label: 'Fair', score: 2 };
  if (score === 3) return { label: 'Good', score: 3 };
  return { label: 'Strong', score: 4 };
}

@Component({
  selector: 'app-change-password-dialog',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>Change password</h2>
    <mat-dialog-content class="form">
      <p class="intro">Choose a strong password with at least 8 characters.</p>

      <mat-form-field appearance="outline">
        <mat-label>Current password</mat-label>
        <input
          matInput
          [type]="showCurrent() ? 'text' : 'password'"
          [(ngModel)]="currentPassword"
          autocomplete="current-password"
          required
        />
        <button
          mat-icon-button
          matSuffix
          type="button"
          (click)="showCurrent.set(!showCurrent())"
          [attr.aria-label]="showCurrent() ? 'Hide password' : 'Show password'"
        >
          <mat-icon>{{ showCurrent() ? 'visibility_off' : 'visibility' }}</mat-icon>
        </button>
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>New password</mat-label>
        <input
          matInput
          [type]="showNew() ? 'text' : 'password'"
          [(ngModel)]="newPassword"
          autocomplete="new-password"
          required
          minlength="8"
        />
        <button
          mat-icon-button
          matSuffix
          type="button"
          (click)="showNew.set(!showNew())"
          [attr.aria-label]="showNew() ? 'Hide password' : 'Show password'"
        >
          <mat-icon>{{ showNew() ? 'visibility_off' : 'visibility' }}</mat-icon>
        </button>
        @if (newPassword.length > 0 && newPassword.length < 8) {
          <mat-hint>Must be at least 8 characters</mat-hint>
        }
      </mat-form-field>

      @if (strength().label) {
        <div class="strength-row" aria-live="polite">
          <div class="strength-track">
            <div class="strength-fill" [class]="'level-' + strength().score" [style.width.%]="strength().score * 25"></div>
          </div>
          <span class="strength-label">{{ strength().label }}</span>
        </div>
      }

      <mat-form-field appearance="outline">
        <mat-label>Confirm new password</mat-label>
        <input
          matInput
          [type]="showNew() ? 'text' : 'password'"
          [(ngModel)]="confirmPassword"
          autocomplete="new-password"
          required
        />
        @if (confirmPassword && confirmPassword !== newPassword) {
          <mat-hint class="mismatch-hint">Passwords do not match</mat-hint>
        }
      </mat-form-field>

      @if (error()) {
        <p class="error-note" role="alert">{{ error() }}</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button [mat-dialog-close]="false" [disabled]="submitting()">Cancel</button>
      <button mat-flat-button color="primary" [disabled]="!valid() || submitting()" (click)="submit()">
        {{ submitting() ? 'Updating…' : 'Update password' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .form {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 360px;
      }

      .intro {
        margin: 0 0 8px;
        font-size: 13px;
        color: var(--text-secondary);
      }

      .strength-row {
        display: flex;
        align-items: center;
        gap: 10px;
        margin: -6px 0 8px;
      }

      .strength-track {
        flex: 1;
        height: 4px;
        background: var(--util-track);
        border-radius: 2px;
        overflow: hidden;
      }

      .strength-fill {
        height: 100%;
        transition: width 0.2s ease;
      }

      .level-1 {
        background: var(--status-error);
      }
      .level-2 {
        background: var(--status-warn);
      }
      .level-3 {
        background: var(--primary-color);
      }
      .level-4 {
        background: var(--status-ok);
      }

      .strength-label {
        font-size: 11px;
        font-weight: 600;
        color: var(--text-secondary);
        min-width: 44px;
        text-align: right;
      }

      .mismatch-hint,
      .error-note {
        color: var(--status-error);
        font-size: 12px;
      }

      .error-note {
        margin: 4px 0 0;
      }
    `,
  ],
})
export class ChangePasswordDialogComponent {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialogRef = inject(MatDialogRef<ChangePasswordDialogComponent, boolean>);

  currentPassword = '';
  newPassword = '';
  confirmPassword = '';

  readonly showCurrent = signal(false);
  readonly showNew = signal(false);
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);

  strength(): { label: string; score: number } {
    return passwordStrength(this.newPassword);
  }

  valid(): boolean {
    return (
      this.currentPassword.length > 0 &&
      this.newPassword.length >= 8 &&
      this.newPassword !== this.currentPassword &&
      this.confirmPassword === this.newPassword
    );
  }

  submit(): void {
    if (!this.valid() || this.submitting()) return;
    this.submitting.set(true);
    this.error.set(null);

    this.api
      .changePassword({
        current_password: this.currentPassword,
        new_password: this.newPassword,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.auth.clearDefaultPasswordFlag();
          this.snackBar.open('Password updated.', 'Dismiss', { duration: 3000 });
          this.dialogRef.close(true);
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          this.error.set(extractErrorMessage(err));
        },
      });
  }
}
