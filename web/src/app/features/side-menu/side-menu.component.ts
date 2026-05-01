import { Component, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-side-menu',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './side-menu.component.html',
  styleUrls: ['./side-menu.component.scss']
})
export class SideMenuComponent {
  @Output() currentClick = new EventEmitter<void>();
  @Output() hourlyClick = new EventEmitter<void>();
  @Output() monthlyClick = new EventEmitter<void>();
  @Output() trendsClick = new EventEmitter<void>();
  @Output() mapsClick = new EventEmitter<void>();
  @Output() detailsClick = new EventEmitter<void>();
  @Output() newsClick = new EventEmitter<void>();

  // Bottom icons
  @Output() scrollTopClick = new EventEmitter<void>();
  @Output() refreshClick = new EventEmitter<void>();

  // Lightweight methods keep the same public API used elsewhere
  onCurrentClick() { this.currentClick.emit(); }
  onHourlyClick() { this.hourlyClick.emit(); }
  onMonthlyClick() { this.monthlyClick.emit(); }
  onTrendsClick() { this.trendsClick.emit(); }
  onMapsClick() { this.mapsClick.emit(); }
  onDetailsClick() { this.detailsClick.emit(); }
  onNewsClick() { this.newsClick.emit(); }
  onScrollTopClick() { this.scrollTopClick.emit(); }
  onRefreshClick() { this.refreshClick.emit(); }
}
