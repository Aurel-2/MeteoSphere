import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { FavoriteResponse, FavoriteService } from '../../core/services/favorite.service';

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './account.html',
  styleUrls: ['./account.scss'],
})
export class Account implements OnInit {

  private auth = inject(AuthService);
  private router = inject(Router);

  private cdr = inject(ChangeDetectorRef); 

  private favoriteService = inject(FavoriteService);


  profile: any = {
    firstName: '',
    lastName: '',
    email: ''
  };

  isEditing = false;
  loading = false;
  error: string | null = null;
  favorites: FavoriteResponse[] = [];
  favoritesLoading = false;
  favoritesError: string | null = null;
  removingFavoriteId: number | null = null;

  ngOnInit(): void {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    this.loadProfile();
    this.loadFavorites();
  }

  loadProfile(): void {
    this.loading = true;
    this.error = null;

    this.auth.getMe().subscribe({
      next: (data) => {
        this.profile = {
          firstName: data?.firstName ?? '',
          lastName: data?.lastName ?? '',
          email: data?.email ?? ''
        };
        this.loading = false;
        this.cdr.detectChanges(); // ✅ Force la mise à jour du template
      },
      error: (err) => {
        if (err instanceof HttpErrorResponse && (err.status === 401 || err.status === 403)) {
          this.auth.logout();
          this.router.navigate(['/login']);
          return;
        }
        this.error = "Impossible de charger le profil";
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }


  loadFavorites(): void {
    this.favoritesLoading = true;
    this.favoritesError = null;

    this.favoriteService.getFavorites().subscribe({
      next: (list) => {
        this.favorites = list;
        this.favoritesLoading = false;
      },
      error: (err) => {
        if (err instanceof HttpErrorResponse && (err.status === 401 || err.status === 403)) {
          this.auth.logout();
          this.router.navigate(['/login']);
          return;
        }
        this.favorites = [];
        this.favoritesError = 'Impossible de charger vos favoris';
        this.favoritesLoading = false;
      }
    });
  }


  toggleEdit(): void {
    this.isEditing = !this.isEditing;
    if (!this.isEditing) {
      this.loadProfile(); // reset si on annule
    }
    this.cdr.detectChanges(); // ✅ Force le changement du label du bouton
  }

  saveProfile(): void {

    const payload = {
      firstName: this.profile.firstName,
      lastName: this.profile.lastName
    };

    this.loading = true;
    this.error = null;


    this.auth.updateMe(payload).subscribe({
      next: (data) => {
        this.profile = {
          firstName: data?.firstName ?? this.profile.firstName,
          lastName: data?.lastName ?? this.profile.lastName,
          email: data?.email ?? this.profile.email
        };
        this.isEditing = false; // ✅ Remet en mode lecture
        this.error = null;
        this.cdr.detectChanges(); // ✅ Le bouton repasse à "Modifier mon profil"
      },
      error: (err) => {
        this.error = "Impossible de mettre à jour le profil";
        this.cdr.detectChanges();
      }
    });
  }


  removeFavorite(stationId: number | undefined): void {
    if (!stationId || this.removingFavoriteId === stationId) {
      return;
    }

    this.removingFavoriteId = stationId;
    this.favoritesError = null;

    this.favoriteService.removeFavorite(stationId).subscribe({
      next: () => {
        this.favorites = this.favorites.filter((favorite) => favorite.station?.id !== stationId);
        this.removingFavoriteId = null;
      },
      error: (err) => {
        this.favoritesError = 'Suppression du favori impossible';
        this.removingFavoriteId = null;
      }
    });
  }

  goToStations(): void {
    this.router.navigate(['/stations']);
  }

  getFavoriteStationId(favorite: FavoriteResponse): number | undefined {
    return favorite.station?.id ?? favorite.stationId;
  }

  getFavoriteStationName(favorite: FavoriteResponse): string {
    const stationId = this.getFavoriteStationId(favorite);
    if (favorite.station?.name) {
      return favorite.station.name;
    }

    return stationId ? `Station #${stationId}` : 'Station indisponible';
  }

  // ✅ logout clean

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}