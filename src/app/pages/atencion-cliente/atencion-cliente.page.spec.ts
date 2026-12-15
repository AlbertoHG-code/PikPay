import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AtencionClientePage } from './atencion-cliente.page';

describe('AtencionClientePage', () => {
  let component: AtencionClientePage;
  let fixture: ComponentFixture<AtencionClientePage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(AtencionClientePage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
