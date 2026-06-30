import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-skeleton-rows',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './skeleton-rows.component.html',
})
export class SkeletonRowsComponent {
  readonly rows = input<number>(6);
  readonly cols = input<number>(5);
  readonly width = input<number>(60);

  protected readonly rowList = computed(() => Array.from({ length: this.rows() }));
  protected readonly colList = computed(() => Array.from({ length: this.cols() }));
}
