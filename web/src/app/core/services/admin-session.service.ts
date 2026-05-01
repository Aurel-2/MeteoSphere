import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { CONFIG } from '../../../environnement/config';

interface CurrentUserResponse {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}

@Injectable({ providedIn: 'root' })
export class AdminSessionService {
  private readonly http = inject(HttpClient);

  readonly isAdmin = signal(false);
  readonly role = signal<string | null>(null);
  readonly loading = signal(false);

  reset(): void {
    this.loading.set(false);
    this.isAdmin.set(false);
    this.role.set(null);
  }

  refresh(): void {
    const token = localStorage.getItem('token');

    if (!token) {
      this.reset();
      return;
    }

    this.loading.set(true);

    this.http
      .get<CurrentUserResponse>(`${CONFIG.API_URL}/user/me`, {
        headers: new HttpHeaders({ Authorization: `Bearer ${token}` }),
      })
      .pipe(
        catchError(() => {
          this.isAdmin.set(false);
          this.role.set(null);
          this.loading.set(false);
          return of(null);
        })
      )
      .subscribe((user) => {
        if (!user) {
          return;
        }

        const role = user.role ?? '';
        this.role.set(role);
        this.isAdmin.set(role === 'ADMIN');
        this.loading.set(false);
      });
  }
}
