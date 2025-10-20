import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

export interface Usuario {
  id: number;
  nombre: string;
  email: string;
}

export interface RegistroData {
  nombre: string;
  email: string;
  contraseña: string;
  telefono?: string;
  direccion?: string;
}

export interface LoginData {
  email: string;
  contraseña: string;
}

export interface LoginResponse {
  mensaje: string;
  token: string;
  usuario: Usuario;
}

export interface RegistroResponse {
  mensaje: string;
  usuario: Usuario;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiUrl = 'http://localhost:3000/api/auth';
  private usuarioActual = new BehaviorSubject<Usuario | null>(null);
  public usuarioActual$ = this.usuarioActual.asObservable();

  constructor(private http: HttpClient) {
    this.cargarUsuarioGuardado();
  }

  registro(datos: RegistroData): Observable<RegistroResponse> {
    return this.http.post<RegistroResponse>(`${this.apiUrl}/registro`, datos);
  }

  login(datos: LoginData): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, datos).pipe(
      tap((respuesta) => {
        if (respuesta && respuesta.token) {
          localStorage.setItem('token', respuesta.token);
          this.usuarioActual.next(respuesta.usuario);
          localStorage.setItem('usuario', JSON.stringify(respuesta.usuario));
        }
      })
    );
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    this.usuarioActual.next(null);
  }

  obtenerToken(): string | null {
    return localStorage.getItem('token');
  }

  estaAutenticado(): boolean {
    return !!this.obtenerToken();
  }

  obtenerUsuarioActual(): Usuario | null {
    return this.usuarioActual.value;
  }

  private cargarUsuarioGuardado(): void {
    const usuario = localStorage.getItem('usuario');
    if (usuario) {
      try {
        this.usuarioActual.next(JSON.parse(usuario));
      } catch (error) {
        console.error('Error al cargar usuario guardado:', error);
        this.logout();
      }
    }
  }
}