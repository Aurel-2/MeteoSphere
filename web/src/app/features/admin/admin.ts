import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, forkJoin, map, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { finalize, timeout } from 'rxjs/operators';
import { CONFIG } from '../../../environnement/config';
import { RegionService } from '../../service/region.service';
import { DepartmentService } from '../../service/department.service';
import { StationService } from '../../service/station.service';
import { AuthService } from '../../core/services/auth.service';
import { Region } from '../../models/region.model';
import { StationResponse } from '../../models/station-response.model';

type Status = 'ok' | 'warn' | 'down';

interface ProbeResult<T> {
  ok: boolean;
  data: T;
  issue?: 'timeout' | 'error';
}

interface KpiCard {
  label: string;
  value: string;
  status: Status;
  hint: string;
}

interface SystemCheck {
  key: string;
  label: string;
  status: Status;
  hint: string;
  url: string;
}

interface UserResponse {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}

interface UserTableRow extends UserResponse {
  deleting?: boolean;
  updatingRole?: boolean;
  roleDraft?: string;
}

interface UserListWrapper {
  items: UserTableRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

interface PipelineListResponse {
  runner: string[];
}

interface PipelineRunResponse {
  pipeline: string;
  success: boolean;
  error?: string;
}

@Component({
  selector: 'app-admin',
  imports: [CommonModule, FormsModule],
  templateUrl: './admin.html',
  styleUrl: './admin.scss',
})
export class Admin implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly regionService = inject(RegionService);
  private readonly departmentService = inject(DepartmentService);
  private readonly stationService = inject(StationService);

  readonly apiUrl = '/api/swagger-ui/index.html';
  readonly etlBaseUrl = '/etl/';
  readonly etlUrl = '/etl/docs';
  readonly grafanaUrl = '/grafana/';
  readonly prometheusUrl = '/prometheus/';
  readonly pgAdminUrl = '/pgadmin/';

  loading = true;
  readonly probeIssues = signal<string[]>([]);
  private refreshNonce = 0;
  lastRefreshAt = '--:--:--';
  pipelineRunning = false;
  pipelineMessage = '';
  selectedPipeline = 'all';

  pipelineList: string[] = ['all', 'station', 'monthly', 'daily'];

  regions: Region[] = [];
  topStationsByAltitude: StationResponse[] = [];
  usersWrapper: UserListWrapper = {
    items: [],
    total: 0,
    page: 1,
    pageSize: 6,
    totalPages: 1,
  };
  userSearchQuery = '';
  stationCoverage = 0;
  userTableHint = 'Connectez-vous en administrateur pour gérer les utilisateurs.';
  userTableError = '';

  kpis: KpiCard[] = [];
  systems: SystemCheck[] = [];
  pipelineSteps = [
    'station : liste des stations.',
    'monthly : données historiques mensuelles.',
    'daily : données historiques journalières.',
    'realtime : données en temps réel.'
  ];

  ngOnInit(): void {
    this.refreshDashboard();
    this.loadPipelineList();
  }

  refreshDashboard(): void {
    const nonce = ++this.refreshNonce;
    this.loading = true;
    this.userTableError = '';
    this.probeIssues.set([]);

    const token = this.getToken();
    const users$ = token
      ? this.probe(
        this.http.get<UserResponse[]>(
          `${CONFIG.API_URL}/user`,
          this.authOptionsWithParams(token, new HttpParams().set('_ts', Date.now().toString()))
        ),
        [] as UserResponse[],
        'users'
      )
      : of({ ok: false, data: [] as UserResponse[] });

    forkJoin({
      regions: this.probe(this.regionService.getAllRegions(), [] as Region[], 'regions'),
      departments: this.probe(this.departmentService.getAllDepartments(), [] as unknown[], 'departments'),
      stations: this.probe(this.stationService.getAllStations(), [] as StationResponse[], 'stations'),
      users: users$,
    })
      .pipe(
        finalize(() => {
          if (nonce === this.refreshNonce) {
            this.loading = false;
          }
        })
      )
      .subscribe(({ regions, departments, stations, users }) => {
        if (nonce !== this.refreshNonce) {
          return;
        }

        this.probeIssues.set([
          ...this.toProbeIssue('regions', regions),
          ...this.toProbeIssue('departments', departments),
          ...this.toProbeIssue('stations', stations),
          ...this.toProbeIssue('users', users),
        ]);

        this.regions = regions.data;
        this.topStationsByAltitude = [...stations.data]
          .filter((station) => station.altitude !== undefined && station.altitude !== null)
          .sort((a, b) => (b.altitude ?? 0) - (a.altitude ?? 0))
          .slice(0, 5);

        this.setUsersWrapper(users.data.map((user) => ({ ...user })));
        this.userTableHint = users.ok
          ? `Utilisateurs chargés: ${users.data.length}`
          : 'Session non authentifiée ou accès refusé sur /api/user.';

        const activeStations = stations.data.filter((station) => !station.endDate).length;
        this.stationCoverage = stations.data.length === 0
          ? 0
          : Math.round((activeStations / stations.data.length) * 100);

        this.kpis = [
          {
            label: 'Régions couvertes',
            value: `${regions.data.length}`,
            status: regions.ok ? 'ok' : 'down',
            hint: regions.ok ? 'Endpoint /regions disponible' : 'Endpoint /regions indisponible',
          },
          {
            label: 'Départements',
            value: `${departments.data.length}`,
            status: departments.ok ? 'ok' : 'down',
            hint: departments.ok ? 'Endpoint /departments disponible' : 'Endpoint /departments indisponible',
          },
          {
            label: 'Stations météo',
            value: `${stations.data.length}`,
            status: stations.ok ? 'ok' : 'down',
            hint: stations.ok ? `${this.stationCoverage}% actives` : 'Endpoint /stations indisponible',
          },
          {
            label: 'Utilisateurs API',
            value: users.ok ? `${users.data.length}` : 'Protégé',
            status: users.ok ? 'ok' : 'warn',
            hint: users.ok ? 'Accès admin confirmé' : 'JWT requis pour /user',
          },
          {
            label: 'ETL / Monitoring',
            value: 'Externe',
            status: 'warn',
            hint: 'Vérification via liens (CORS navigateur sur 3000/9090).',
          }
        ];

        this.systems = [
          {
            key: 'api',
            label: 'API Spring Boot',
            status: regions.ok || departments.ok || stations.ok ? 'ok' : 'down',
            hint: regions.ok || departments.ok || stations.ok ? 'Actuator/REST répond' : 'Vérifier service api:8080',
            url: this.apiUrl,
          },
          {
            key: 'etl',
            label: 'ETL FastAPI',
            status: 'ok',
            hint: 'Pilotage via bouton de lancement pipeline.',
            url: this.etlUrl,
          },
          {
            key: 'prometheus',
            label: 'Prometheus',
            status: 'warn',
            hint: 'Statut non sondé depuis le navigateur pour éviter les erreurs CORS.',
            url: this.prometheusUrl,
          },
          {
            key: 'grafana',
            label: 'Grafana',
            status: 'warn',
            hint: 'Statut non sondé depuis le navigateur pour éviter les erreurs CORS.',
            url: this.grafanaUrl,
          },
          {
            key: 'pgadmin',
            label: 'PgAdmin',
            status: 'warn',
            hint: 'Interface d\'administration PostgreSQL.',
            url: this.pgAdminUrl,
          },
        ];

        this.lastRefreshAt = new Date().toLocaleTimeString();
      });
  }

  runSelectedPipeline(): void {
    if (!this.selectedPipeline || this.pipelineRunning) {
      return;
    }

    this.pipelineRunning = true;
    this.pipelineMessage = 'Lancement du pipeline en cours...';

    this.http
      .post<PipelineRunResponse>(
        `${this.etlBaseUrl}historic/${this.selectedPipeline}`,
        {}
      )
      .pipe(
        catchError(() => {
          this.pipelineMessage = 'Echec du lancement pipeline (service ETL indisponible).';
          this.pipelineRunning = false;
          return of(null);
        })
      )
      .subscribe((result) => {
        if (!result) {
          return;
        }

        this.pipelineMessage = result.success
          ? `Pipeline ${result.pipeline} termine avec succes.`
          : `Pipeline ${result.pipeline} en erreur: ${result.error ?? 'erreur inconnue'}`;
        this.pipelineRunning = false;
        if (result.success) {
          this.refreshDashboard();
        }
      });
  }

  changeUsersPage(delta: number): void {
    const nextPage = this.usersWrapper.page + delta;
    if (nextPage < 1 || nextPage > this.filteredTotalPages) {
      return;
    }
    this.usersWrapper = {
      ...this.usersWrapper,
      page: nextPage,
    };
  }

  setUserSearchQuery(query: string): void {
    this.userSearchQuery = query;
    this.usersWrapper = {
      ...this.usersWrapper,
      page: 1,
    };
  }

  private loadPipelineList(): void {
    this.http
      .get<PipelineListResponse>(`${this.etlBaseUrl}historic/list_pipelines`)
      .pipe(
        catchError(() => of({ runner: ['all', 'station', 'monthly', 'daily', 'realtime'] }))
      )
      .subscribe((result) => {
        const list = result.runner?.length ? result.runner : ['all', 'station', 'monthly', 'daily', 'realtime'];
        this.pipelineList = list;
        if (!list.includes(this.selectedPipeline)) {
          this.selectedPipeline = list[0] ?? 'all';
        }
      });
  }

  private setUsersWrapper(users: UserTableRow[]): void {
    const normalizedUsers = users.map((user) => ({
      ...user,
      roleDraft: this.normalizeRole(user.role),
    }));
    const total = users.length;
    const totalPages = Math.max(1, Math.ceil(total / this.usersWrapper.pageSize));
    this.usersWrapper = {
      ...this.usersWrapper,
      items: normalizedUsers,
      total,
      totalPages,
      page: Math.min(this.usersWrapper.page, totalPages),
    };
  }

  updateUserRole(row: UserTableRow): void {
    const token = this.getToken();
    const nextRole = this.normalizeRole(row.roleDraft ?? row.role);
    const currentRole = this.normalizeRole(row.role);

    if (!token || row.updatingRole || !nextRole || nextRole === currentRole) {
      return;
    }

    row.updatingRole = true;
    this.userTableError = '';

    this.http
      .put<UserResponse>(
        `${CONFIG.API_URL}/user/${row.id}/role`,
        { role: nextRole },
        this.authOptions(token)
      )
      .pipe(
        catchError(() => {
          this.userTableError = 'Mise a jour du role impossible: droits insuffisants ou API indisponible.';
          row.updatingRole = false;
          row.roleDraft = currentRole;
          return of(null);
        })
      )
      .subscribe((updated) => {
        if (!updated) {
          return;
        }

        row.role = this.normalizeRole(updated.role);
        row.roleDraft = row.role;
        row.updatingRole = false;
        this.userTableHint = `Role mis a jour pour ${row.email}`;
        this.refreshDashboard();
      });
  }

  deleteUser(row: UserTableRow): void {
    const token = this.getToken();
    if (!token || row.deleting) {
      return;
    }

    row.deleting = true;
    this.userTableError = '';

    this.http
      .delete(`${CONFIG.API_URL}/user/${row.id}`, this.authOptions(token))
      .pipe(
        catchError(() => {
          this.userTableError = 'Suppression impossible: droits insuffisants ou API indisponible.';
          row.deleting = false;
          return of(null);
        })
      )
      .subscribe((result) => {
        if (result !== null) {
          const remainingUsers = this.usersWrapper.items.filter((user) => user.id !== row.id);
          this.setUsersWrapper(remainingUsers);
          this.userTableHint = `Utilisateurs restants: ${this.usersWrapper.total}`;
          this.refreshDashboard();
        }
      });
  }

  get filteredUsers(): UserTableRow[] {
    const query = this.userSearchQuery.trim().toLowerCase();
    if (!query) {
      return this.usersWrapper.items;
    }

    return this.usersWrapper.items.filter((user) => {
      const role = this.normalizeRole(user.role);
      const searchable = `${user.id} ${user.firstName} ${user.lastName} ${user.email} ${role}`.toLowerCase();
      return searchable.includes(query);
    });
  }

  get filteredTotalPages(): number {
    return Math.max(1, Math.ceil(this.filteredUsers.length / this.usersWrapper.pageSize));
  }

  get pagedUsers(): UserTableRow[] {
    const currentPage = Math.min(this.usersWrapper.page, this.filteredTotalPages);
    const start = (currentPage - 1) * this.usersWrapper.pageSize;
    const end = start + this.usersWrapper.pageSize;
    return this.filteredUsers.slice(start, end);
  }

  badgeClass(status: Status): string {
    return `status-${status}`;
  }

  private probe<T>(source$: Observable<T>, fallback: T, label: string): Observable<ProbeResult<T>> {
    return source$.pipe(
      timeout(10000),
      map((data) => ({ ok: true, data })),
      catchError((error: unknown) => {
        const timeoutIssue = this.isTimeoutError(error);
        const issue: ProbeResult<T>['issue'] = timeoutIssue ? 'timeout' : 'error';
        
        return of({ ok: false, data: fallback, issue });
      })
    );
  }

  private isTimeoutError(error: unknown): boolean {
    if (!error || typeof error !== 'object') {
      return false;
    }
    const candidate = error as { name?: string; message?: string };
    return candidate.name === 'TimeoutError' || candidate.message === 'Timeout has occurred';
  }

  private toProbeIssue(label: string, result: ProbeResult<unknown>): string[] {
    if (result.ok || !result.issue) {
      return [];
    }
    return [result.issue === 'timeout' ? `${label}: timeout (10s)` : `${label}: erreur API`];
  }

  private getToken(): string | null {
    return localStorage.getItem('token');
  }

  normalizeRole(role: string | null | undefined): string {
    if (!role) {
      return 'USER';
    }
    return role.startsWith('ROLE_') ? role.slice(5).toUpperCase() : role.toUpperCase();
  }

  private authOptions(token: string): { headers: HttpHeaders } {
    return {
      headers: new HttpHeaders({
        Authorization: `Bearer ${token}`,
      }),
    };
  }

  private authOptionsWithParams(token: string, params: HttpParams): { headers: HttpHeaders; params: HttpParams } {
    return {
      headers: new HttpHeaders({
        Authorization: `Bearer ${token}`,
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache',
      }),
      params,
    };
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}