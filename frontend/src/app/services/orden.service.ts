import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface CrearOrden {
  items: Array<{ computador_id: number; cantidad: number }>;
  precio_total: number;
}

@Injectable({
  providedIn: 'root',
})
export class OrdenService {
  private apiUrl = 'http://localhost:3000/api/ordenes';

  constructor(private http: HttpClient) {}

  crearOrden(datos: CrearOrden): Observable<any> {
    return this.http.post(`${this.apiUrl}`, datos);
  }

  obtenerMisOrdenes(): Observable<any> {
    return this.http.get(`${this.apiUrl}/mis-ordenes`);
  }

  obtenerOrdenPorId(id: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/${id}`);
  }

  actualizarEstado(id: number, estado: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, { estado });
  }
}