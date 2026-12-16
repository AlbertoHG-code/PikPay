import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { HistorialPage, aMovimiento } from './historial.page';

describe('HistorialPage', () => {
  let component: HistorialPage;
  let fixture: ComponentFixture<HistorialPage>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(HistorialPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('convierte transacciones del backend en movimientos', () => {
    const base = {
      id: 't1', cobroId: 'c1', folio: 7, concepto: 'Tacos', nombreComercial: 'Taquería',
      importe: 120.5, metodo: 'CODIGO_CORTO' as const, fechaInicio: '2026-12-15T10:00:00Z',
    };
    const pago = aMovimiento({ ...base, estado: 'COMPLETADA', soyPagador: true });
    expect(pago).toMatchObject({ tipo: 'pago', nombre: 'Taquería', estado: 'Completado', importe: 120.5 });
    expect(pago.concepto).toContain('Folio 7');
    const cobro = aMovimiento({ ...base, estado: 'EN_AUTORIZACION', soyPagador: false });
    expect(cobro).toMatchObject({ tipo: 'cobro', nombre: 'Cobro por código', estado: 'Pendiente' });
    expect(aMovimiento({ ...base, estado: 'RECHAZADA', soyPagador: true }).estado).toBe('Cancelado');
  });
});
