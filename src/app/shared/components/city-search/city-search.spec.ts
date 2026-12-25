import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { CommonService } from '../../../core/services/common.service';
import { CitySearch } from './city-search';

describe('CitySearch', () => {
  let component: CitySearch;
  let fixture: ComponentFixture<CitySearch>;
  let search: jasmine.Spy;

  const type = (name: string) => {
    component.ulbNameControl.setValue(name);
    jasmine.clock().tick(500);
  };
  // The parent sends the selected ULB's name, or '' to clear it.
  const setCityName = (name: string) => {
    fixture.componentRef.setInput('cityName', name);
    fixture.detectChanges();
  };

  beforeEach(async () => {
    search = jasmine.createSpy('postGlobalSearchData').and.returnValue(of({ data: [{ _id: 'ulb1', name: 'Lucknow' }] }));

    await TestBed.configureTestingModule({
      imports: [CitySearch],
      providers: [
        provideZonelessChangeDetection(),
        { provide: CommonService, useValue: { postGlobalSearchData: search } },
      ],
    })
    .compileComponents();

    jasmine.clock().install().mockDate();
    fixture = TestBed.createComponent(CitySearch);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => jasmine.clock().uninstall());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should find the same ULB again after the parent clears it', () => {
    type('Lucknow');
    expect(component.filteredUlbs().length).toBe(1);

    setCityName('Lucknow');
    expect(component.filteredUlbs().length).toBe(0);

    setCityName('');
    expect(component.ulbNameControl.value).toBe('');
    type('Lucknow');
    expect(component.filteredUlbs().length).toBe(1);
  });

  it('should not repeat a search while its results are shown', () => {
    type('Lucknow');
    type('Lucknow');
    expect(search).toHaveBeenCalledTimes(1);

    type('Agra');
    expect(search).toHaveBeenCalledTimes(2);
  });
});
