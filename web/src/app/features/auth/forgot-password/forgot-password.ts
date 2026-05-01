import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forgot-password',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.scss',
})
export class ForgotPassword {
  email = '';
  submitted = false;
  emailTouched = false;

  get isEmailValid(): boolean {
    if (!this.email.trim()) {
      return false;
    }
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim());
  }

  get showEmailError(): boolean {
    return this.emailTouched && !this.isEmailValid;
  }

  markTouched(): void {
    this.emailTouched = true;
  }

  submit(): void {
    this.emailTouched = true;
    if (!this.isEmailValid) {
      return;
    }
    this.submitted = true;
  }
}
