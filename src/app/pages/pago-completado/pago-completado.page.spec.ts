import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PagoCompletadoPage } from './pago-completado.page';

describe('PagoCompletadoPage', () => {
  let component: PagoCompletadoPage;
  let fixture: ComponentFixture<PagoCompletadoPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(PagoCompletadoPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
