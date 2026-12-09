import { ChangeDetectionStrategy, Component, Inject, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';

import { ApiService } from '../../shared/api.service';
import { User } from '../../shared/models';
import { extractErrorMessage } from '../http-error.util';

export interface ResetPasswordDialogData {
  user: User;
}

@Component({
  selector: 'app-reset-password-dialog',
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
    <h2 mat-dialog-title>Reset password — {{ data.user.username }}</h2>
    <mat-dialog-content class="form">
      <p class="intro">Set a new password (at least 8 characters) for this user account.</p>

      <mat-form-field appearance="outline">
        <mat-label>New password</mat-label>
        <input
          matInput
          [type]="showPassword() ? 'text' : 'password'"
          [(ngModel)]="newPassword"
          autocomplete="new-password"
          required
          minlength="8"
        />
        <button
          mat-icon-button
          matSuffix
          type="button"
          (click)="showPassword.set(!showPassword())"
          [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
        >
          <mat-icon>{{ showPassword() ? 'visibility_off' : 'visibility' }}</mat-icon>
        </button>
      </mat-form-field>

      <mat-form-field appearance="outline">
        <mat-label>Confirm new password</mat-label>
        <input
          matInput
          [type]="showPassword() ? 'text' : 'password'"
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
        {{ submitting() ? 'Saving…' : 'Set password' }}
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
export class ResetPasswordDialogComponent {
  private readonly api = inject(ApiService);
  private readonly dialogRef = inject(MatDialogRef<ResetPasswordDialogComponent, boolean>);

  newPassword = '';
  confirmPassword = '';

  readonly showPassword = signal(false);
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);

  constructor(@Inject(MAT_DIALOG_DATA) readonly data: ResetPasswordDialogData) {}

  valid(): boolean {
    return this.newPassword.length >= 8 && this.confirmPassword === this.newPassword;
  }

  submit(): void {
    if (!this.valid() || this.submitting()) return;
    this.submitting.set(true);
    this.error.set(null);

    this.api.resetUserPassword(this.data.user.id, { new_password: this.newPassword }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.dialogRef.close(true);
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.error.set(extractErrorMessage(err));
      },
    });
  }
}
