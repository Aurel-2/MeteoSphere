import { Component, inject, OnInit } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter, finalize, take } from 'rxjs/operators';
import { CitySearchService } from '../services/city-search.service';
import { RegionSearchService } from '../services/region-search.service';
import { SideMenuService } from '../services/side-menu.service';
import { AuthService } from '../services/auth.service';
import { AdminSessionService } from '../services/admin-session.service';
import { MatBadgeModule } from '@angular/material/badge';
import {MatRadioModule} from '@angular/material/radio';

type Theme =
  | 'light' | 'aurora' | 'dark' | 'ocean' | 'sunset'
  | 'magenta' | 'sky' | 'storm' | 'frost' | 'rain'
  | 'snow' | 'fog' | 'heat' | 'deepblue';

const THEMES: Theme[] = [
  'light', 'aurora', 'dark', 'ocean', 'sunset',
  'magenta', 'sky', 'storm', 'frost', 'rain', 'snow', 'fog', 'heat', 'deepblue'
];

@Component({
  selector: 'app-header',
  imports: [
    CommonModule,
    MatToolbarModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatRadioModule,
    FormsModule,
    RouterModule,
    MatBadgeModule,
  ],
  templateUrl: './header.html',
  styleUrls: ['./header.scss'],
})
export class Header implements OnInit {
  notificationCount = 0;
  notificationSeen = false;
  city = '';
  currentUrl = '';
  currentTheme: Theme = 'light';
  private accountNavigationPending = false;

  private document = inject(DOCUMENT);
  private citySearch = inject(CitySearchService);
  private regionSearch = inject(RegionSearchService);
  private sideMenu = inject(SideMenuService);
  public auth = inject(AuthService);
  private adminSession = inject(AdminSessionService);

  constructor(private router: Router) {}

  get isHome(): boolean {
    const path = this.currentUrl.split('?')[0].split('#')[0];
    return path === '/' || path === '/home' || path.startsWith('/home/');
  }

  ngOnInit(): void {
    this.currentUrl = this.router.url;

    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        this.currentUrl = this.router.url;
      });

    const saved = localStorage.getItem('app-theme') as Theme;
    if (saved && THEMES.includes(saved)) this.currentTheme = saved;

    if (this.auth.isLoggedIn()) {
      this.adminSession.refresh();
    }

    this.applyTheme(this.currentTheme);
  }

  // 🔥 LOGIN / ACCOUNT LOGIC
  onLoginClick(): void {
    if (this.accountNavigationPending) {
      return;
    }

    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    this.accountNavigationPending = true;

    this.auth
      .getMe()
      .pipe(
        take(1),
        finalize(() => {
          this.accountNavigationPending = false;
        })
      )
      .subscribe({
        next: (user) => {
          const role = typeof user?.role === 'string' ? user.role.toUpperCase() : '';
          this.adminSession.refresh();
          this.router.navigate([role === 'ADMIN' ? '/admin' : '/compte']);
        },
        error: () => {
          this.adminSession.refresh();
          const fallback = this.adminSession.isAdmin() ? '/admin' : '/compte';
          this.router.navigate([fallback]);
        }
      });
  }

  isLogged$ = this.auth.isLoggedIn$;

  logout(): void {
    this.auth.logout();
    this.adminSession.reset();
    this.router.navigate(['/login']);
  }

  setTheme(theme: Theme): void {
    this.currentTheme = theme;
    this.applyTheme(theme);
    localStorage.setItem('app-theme', theme);
  }

  searchCity(): void {
    const input = this.city.trim();
    if (!input) return;

    this.regionSearch.searchRegionByName(input).subscribe((region) => {
      if (region) {
        this.router.navigate(['/home'], { queryParams: { region: region.name } });
      } else {
        this.citySearch.setCity(input);
      }
    });
  }

  onNotificationClick(): void {
    this.notificationSeen = true;
    this.notificationCount = 0;

    this.router.navigate(['/home'], { fragment: 'alerts' }).then(() => {
      setTimeout(() => {
        const el = this.document.getElementById('alerts');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 200);
    });
  }

  onAnalysisClick(section: string): void {
    if (section === 'vigilances') {
      this.router.navigate(['/vigilance']);
      return;
    }
    if (section === 'tendances') {
      this.router.navigate(['/tendances']);
      return;
    }
    this.router.navigate(['/home'], { fragment: `analysis-${section}` });
  }

  toggleSideMenu(): void {
    this.sideMenu.toggle();
  }
  

  private applyTheme(theme: Theme): void {
    const body = this.document.body;
    body.classList.remove(...THEMES.map(t => `theme-${t}`));
    body.classList.add(`theme-${theme}`);
  }
}