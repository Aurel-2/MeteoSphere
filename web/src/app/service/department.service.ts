import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CONFIG } from '../../environnement/config';
import { Department } from '../models/department.model';

@Injectable({
  providedIn: 'root'
})
export class DepartmentService {

  constructor(private http: HttpClient) {}

  getAllDepartments(): Observable<Department[]> {
    return this.http.get<Department[]>(`${CONFIG.API_URL}/departments`);
  }

  getDepartmentByCode(code: string): Observable<Department> {
    return this.http.get<Department>(`${CONFIG.API_URL}/departments/code/${code}`);
  }

  getDepartmentsByRegion(regionId: number): Observable<Department[]> {
    return this.http.get<Department[]>(`${CONFIG.API_URL}/departments/region/${regionId}`);
  }
}
