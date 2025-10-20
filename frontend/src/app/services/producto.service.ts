import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Computador {
  id?: number;
  nombre: string;
  descripcion?: string;
  marca: string;
  modelo?: string;
  precio: number;
  procesador?: string;
  ram?: string;
  almacenamiento?: string;
  pantalla?: string;
  stock: number;
  imagen_url?: string;
  fecha_registro?: string;
}

export interface FiltrosBusqueda {
  marca?: string;
  precioMin?: number;
  precioMax?: number;
  busqueda?: string;
}

@Injectable({
  providedIn: 'root',
})
export class ProductoService {
  private apiUrl = 'http://localhost:3000/api/computadores';

  constructor(private http: HttpClient) {}

  // Obtener todos los computadores
  obtenerComputadores(): Observable<Computador[]> {
    return this.http.get<Computador[]>(this.apiUrl);
  }

  // Obtener un computador por ID
  obtenerComputadorPorId(id: number): Observable<Computador> {
    return this.http.get<Computador>(`${this.apiUrl}/${id}`);
  }

  // Crear un nuevo computador
  crearComputador(computador: Computador): Observable<any> {
    return this.http.post(`${this.apiUrl}`, computador);
  }

  // Actualizar un computador
  actualizarComputador(id: number, computador: Computador): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, computador);
  }

  // Eliminar un computador
  eliminarComputador(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }

  // Buscar computadores con filtros
  buscarComputadores(filtros: FiltrosBusqueda): Observable<Computador[]> {
    let params = new HttpParams();

    if (filtros.marca) params = params.set('marca', filtros.marca);
    if (filtros.precioMin) params = params.set('precioMin', filtros.precioMin.toString());
    if (filtros.precioMax) params = params.set('precioMax', filtros.precioMax.toString());
    if (filtros.busqueda) params = params.set('busqueda', filtros.busqueda);

    return this.http.get<Computador[]>(`${this.apiUrl}/buscar`, { params });
  }
}