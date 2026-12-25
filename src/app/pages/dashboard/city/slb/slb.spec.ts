import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';

import { DashboardService } from '../../dashboard-service';
import { Slb } from './slb';

describe('Slb', () => {
  let component: Slb;
  let fixture: ComponentFixture<Slb>;
  // One entry per API call.
  let requests: { compareUlbId: string; year: string; response: Subject<any> }[];

  const UP_ULB: any = { _id: 'up1', name: 'Lucknow', state: { code: 'UP' } };
  const TS_ULB: any = { _id: 'ts1', name: 'Warangal', state: { code: 'TS' } };
  const lastRequest = () => requests[requests.length - 1];
  const respond = (request: { response: Subject<any> }, compPercentage: number | null) => {
    request.response.next({ data: [{ name: 'Coverage', value: 50, nationalValue: 40, benchMarkValue: 100, unitType: 'Percent', ulbName: 'Agra', compPercentage }] });
    request.response.complete();
  };

  beforeEach(async () => {
    requests = [];
    const fetchCitySlbChartData = (_type: string, compareUlbId: string, _ulb: string, year: string) => {
      const response = new Subject<any>();
      requests.push({ compareUlbId, year, response });
      return response;
    };

    await TestBed.configureTestingModule({
      imports: [Slb],
      providers: [
        provideZonelessChangeDetection(),
        { provide: DashboardService, useValue: { fetchCitySlbChartData } },
      ],
    })
      .overrideComponent(Slb, { set: { template: '', imports: [] } })
      .compileComponents();

    fixture = TestBed.createComponent(Slb);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('ulbSlug', 'agra');
    fixture.componentRef.setInput('ulbId', 'agra1');
    fixture.componentRef.setInput('years', ['2025-26', '2024-25', '2020-21']);
    component.currentSelectedButtonKey.set('Water Supply');
    fixture.detectChanges();
  });

  it('should request the latest year', () => {
    expect(component).toBeTruthy();
    expect(lastRequest().year).toBe('2025-26');
  });

  it('should drop a comparison that is not allowed for the new year', () => {
    component.onUlbSelected(UP_ULB);
    expect(lastRequest().compareUlbId).toBe('up1');

    component.myForm.patchValue({ year: '2024-25' });

    expect(lastRequest().year).toBe('2024-25');
    expect(lastRequest().compareUlbId).toBe('');
    expect(component.isCompareUlb).toBeFalse();
    expect(component.compareUlbName()).toBe('');
  });

  it('should keep a comparison that is allowed for the new year', () => {
    component.onUlbSelected(TS_ULB);
    component.myForm.patchValue({ year: '2024-25' });
    expect(lastRequest().compareUlbId).toBe('ts1');

    component.onUlbSelected(UP_ULB);
    component.myForm.patchValue({ year: '2020-21' });
    expect(component.isCompareUlb).toBeFalse();

    component.onUlbSelected(UP_ULB);
    component.myForm.patchValue({ year: '2025-26' });
    expect(lastRequest().compareUlbId).toBe('up1');
  });

  it('should ignore a late response of the previous comparison', () => {
    component.onUlbSelected(TS_ULB);
    const first = lastRequest();
    component.onUlbSelected(UP_ULB);
    const second = lastRequest();

    respond(first, null);
    expect(component.isCompareUlb).toBeTrue();
    expect(component.compareUlbName()).toBe('Lucknow');

    respond(second, 70);
    expect(component.isCompareUlb).toBeTrue();
    expect(component.chartData[0].datasets[0].data[0]).toBe(70);
    expect(component.isLoading()).toBeFalse();
  });

  it('should show the benchmark when the compared ULB has no data', () => {
    component.onUlbSelected(UP_ULB);
    respond(lastRequest(), null);

    expect(component.isCompareUlb).toBeFalse();
    expect(component.compareUlbName()).toBe('');
    expect(component.chartData[0].datasets[0].label).toBe('Benchmark');
  });

  it('should stop loading and drop the old charts when a request fails', () => {
    spyOn(console, 'error');
    component.onUlbSelected(TS_ULB);
    respond(lastRequest(), 70);
    expect(component.chartData.length).toBe(1);

    component.myForm.patchValue({ year: '2024-25' });
    lastRequest().response.error(new Error('Server error'));

    expect(component.isLoading()).toBeFalse();
    expect(component.chartData).toEqual([]);
    expect(component.legendItems).toEqual([]);
    expect(component.compareUlbName()).toBe('');

    component.myForm.patchValue({ year: '2025-26' });
    expect(component.isLoading()).toBeTrue();
    expect(lastRequest().compareUlbId).toBe('');
    respond(lastRequest(), null);
    expect(component.isLoading()).toBeFalse();
    expect(component.chartData.length).toBe(1);
  });
});
