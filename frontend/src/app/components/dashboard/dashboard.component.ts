import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, Usuario } from '../../services/auth.service';
import { HttpClient } from '@angular/common/http';

interface Computador {
  id: number;
  nombre: string;
  marca: string;
  modelo: string;
  precio: number;
  procesador: string;
  ram: string;
  almacenamiento: string;
  pantalla: string;
  stock: number;
  imagen_url?: string;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css'],
  standalone: false
})
export class DashboardComponent implements OnInit {
  usuarioActual: Usuario | null = null;
  computadores: Computador[] = [];
  cargando = false;
  carrito: Computador[] = [];

  constructor(
    private authService: AuthService,
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.usuarioActual = this.authService.obtenerUsuarioActual();
    this.cargarComputadores();
  }

  cargarComputadores(): void {
    this.cargando = true;
    this.http
      .get<Computador[]>('http://localhost:3000/api/computadores')
      .subscribe({
        next: (datos) => {
          this.computadores = datos;
          this.cargando = false;
        },
        error: (err) => {
          console.error('Error al cargar computadores:', err);
          this.cargando = false;
        },
      });
  }

  agregarAlCarrito(computador: Computador): void {
    this.carrito.push(computador);
    alert(`${computador.nombre} agregado al carrito`);
  }

  obtenerTotalCarrito(): number {
    return this.carrito.reduce((total, comp) => total + comp.precio, 0);
  }

  aplicarFiltros(filtros: any): void {
    console.log('Filtros aplicados:', filtros);
  }

  irAAgregarComputador(): void {
    this.router.navigate(['/agregar-computador']);
  }
}