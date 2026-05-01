
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ObservationMonthlyService } from '../../service/observation-monthly.service';
import { ObservationMonthlyAujourdHuiDansLHistoireDTO } from '../../models/observation-monthly-aujourdhui-histoire.model';

@Component({
  selector: 'app-historical-summary',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './historical-summary.component.html',
  styleUrls: ['./historical-summary.component.css']
})
export class HistoricalSummaryComponent {
  @Input() data?: ObservationMonthlyAujourdHuiDansLHistoireDTO;
  @Input() loading = false;
}
