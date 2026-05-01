import { Component, HostBinding, OnInit, inject } from '@angular/core';
import { CommonModule, DOCUMENT } from '@angular/common';
import { RouterModule, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Header } from './core/header/header';
import { Footer } from './core/footer/footer';
import { SideMenuService } from './core/services/side-menu.service';
import { AdminSessionService } from './core/services/admin-session.service';
import { AuthService } from './core/services/auth.service';
import{TranslateModule, TranslateLoader} from '@ngx-translate/core';
import { HttpClient } from '@angular/common/http';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';

/*export function HttpLoaderFactory(http: HttpClient) {
 return new TranslateHttpLoader(http, './assets/i18n/', '.json');
}*/

@Component({
  selector: 'app-root',
imports: [
  CommonModule,
  Header,
  Footer,
  RouterOutlet,
  RouterModule,
  MatIconModule,
  TranslateModule
],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  private document = inject(DOCUMENT);
  private sideMenu = inject(SideMenuService);
  private adminSession = inject(AdminSessionService);
  private auth = inject(AuthService);
  currentTheme:
    | 'light'
    | 'aurora'
    | 'dark'
    | 'ocean'
    | 'sunset'
    | 'magenta'
    | 'sky'
    | 'storm'
    | 'frost'
    | 'rain'
    | 'snow'
    | 'fog'
    | 'heat'
    | 'night'
    | 'deepblue' = 'light';

  @HostBinding('class.app-menu-open')
  get isMenuOpen(): boolean {
    return this.sideMenu.isOpen();
  }

  get showAdminLink(): boolean {
    return this.auth.isLoggedIn() && this.adminSession.isAdmin();
  }


  ngOnInit(): void {
    const savedTheme = localStorage.getItem('app-theme');
    if ([
      'aurora', 'light', 'dark', 'ocean', 'sunset', 'magenta', 'sky', 'storm',
      'frost', 'rain', 'snow', 'fog', 'heat', 'night', 'deepblue'
    ].includes(savedTheme as string)) {
      this.currentTheme = savedTheme as any;
    }

    this.adminSession.refresh();
    this.applyTheme(this.currentTheme);
  }

  setTheme(
    theme:
      | 'light'
      | 'aurora'
      | 'dark'
      | 'ocean'
      | 'sunset'
      | 'magenta'
      | 'sky'
      | 'storm'
      | 'frost'
      | 'rain'
      | 'snow'
      | 'fog'
      | 'heat'
      | 'night'
      | 'deepblue'
  ): void {
    this.currentTheme = theme;
    this.applyTheme(theme);
    localStorage.setItem('app-theme', theme);
  }

  closeSideMenu(): void {
    this.sideMenu.close();
  }

  private applyTheme(
    theme:
      | 'light'
      | 'aurora'
      | 'dark'
      | 'ocean'
      | 'sunset'
      | 'magenta'
      | 'sky'
      | 'storm'
      | 'frost'
      | 'rain'
      | 'snow'
      | 'fog'
      | 'heat'
      | 'night'
      | 'deepblue'
  ): void {
    const body = this.document.body;
    body.classList.remove(
      'theme-light',
      'theme-aurora',
      'theme-dark',
      'theme-ocean',
      'theme-sunset',
      'theme-magenta',
      'theme-sky',
      'theme-storm',
      'theme-frost',
      'theme-rain',
      'theme-snow',
      'theme-fog',
      'theme-heat',
      'theme-night',
      'theme-deepblue'
    );
    body.classList.add(`theme-${theme}`);
  }

}
