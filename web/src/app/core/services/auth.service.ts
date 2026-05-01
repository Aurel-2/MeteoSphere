import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CONFIG } from '../../../environnement/config';
import { BehaviorSubject } from 'rxjs';

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token?: string;
  message?: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${CONFIG.API_URL}/auth`;
  private readonly TOKEN_KEY = 'token';
  private readonly LEGACY_TOKEN_KEY = 'auth_token';
 

  register(user: RegisterRequest): Observable<AuthResponse> {
    return this.http.post(`${this.baseUrl}/register`, user);
  }
  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http.post(`${this.baseUrl}/login`, credentials);
  }

  private loggedIn = new BehaviorSubject<boolean>(this.hasToken());
isLoggedIn$ = this.loggedIn.asObservable();

private hasToken(): boolean {
  return !!this.getToken();
}


saveToken(token: string): void {
  localStorage.setItem(this.TOKEN_KEY, token);
  localStorage.setItem(this.LEGACY_TOKEN_KEY, token);
  this.loggedIn.next(true); 
}

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY) ?? localStorage.getItem(this.LEGACY_TOKEN_KEY);
  }

  isLoggedIn(): boolean {
  return !!this.getToken();
}

logout(): void {
  localStorage.removeItem(this.TOKEN_KEY);
  localStorage.removeItem(this.LEGACY_TOKEN_KEY);
  this.loggedIn.next(false); 
}


getMe(): Observable<any> {
  return this.http.get(`${CONFIG.API_URL}/users/me`, this.getAuthHeaders());
}

updateMe(data: any): Observable<any> {
  return this.http.put(
    `${CONFIG.API_URL}/users/me`,
    data,
    this.getAuthHeaders()
  );
}
getAuthHeaders() {
  const token = this.getToken();

  return {
    headers: {
      Authorization: `Bearer ${token}`
    }
  };
}

}
