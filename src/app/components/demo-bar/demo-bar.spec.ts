import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DemoBar } from './demo-bar';

describe('DemoBar', () => {
  let component: DemoBar;
  let fixture: ComponentFixture<DemoBar>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DemoBar],
    }).compileComponents();

    fixture = TestBed.createComponent(DemoBar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
