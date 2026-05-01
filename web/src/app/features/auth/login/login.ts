import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthResponse, AuthService, LoginRequest } from '../../../core/services/auth.service';
import { AdminSessionService } from '../../../core/services/admin-session.service';
import { of } from 'rxjs';
import { catchError, finalize, switchMap, tap } from 'rxjs/operators';

interface CurrentUserRole {
  role?: string | null;
}

@Component({
  selector: 'app-login',
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrls: ['./login.scss']
})
export class LoginComponent {

  loginForm!: FormGroup;
  submitting = false;
  errorMessage: string | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private adminSession: AdminSessionService,
    private router: Router
  ) {
    this.initForm();
  }

  private initForm(): void {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]]
    });
  }

  login(): void {
    if (this.loginForm.invalid || this.submitting) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.errorMessage = null;

    const credentials: LoginRequest = {
      email: this.loginForm.value.email,
      password: this.loginForm.value.password
    };

    this.authService.login(credentials)
      .pipe(
        tap((res: AuthResponse) => {
          if (!res?.token) {
            throw new Error('Token manquant dans la reponse de connexion');
          }

          this.authService.saveToken(res.token);
          this.adminSession.refresh();
        }),
        switchMap(() =>
          this.authService.getMe().pipe(
            catchError(() => of({ role: 'USER' } as CurrentUserRole))
          )
        ),
        finalize(() => {
          this.submitting = false;
        })
      )
      .subscribe({
      next: (user: CurrentUserRole) => {
        this.router.navigate([this.resolveTargetByRole(user.role)]);
      },
      error: (err: HttpErrorResponse | Error) => {
        console.error('Erreur login', err);
        if (err instanceof HttpErrorResponse) {
          this.errorMessage =
            (err.error as { message?: string } | null)?.message || 'Email ou mot de passe incorrect';
          return;
        }

        this.errorMessage = 'Connexion impossible pour le moment';
      }
    });
  }

  private resolveTargetByRole(role: string | null | undefined): string {
    return (role ?? '').toUpperCase() === 'ADMIN' ? '/admin' : '/compte';
  }
}
