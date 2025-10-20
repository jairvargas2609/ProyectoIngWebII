import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';

export interface ItemCarrito {
  id: number;
  nombre: string;
  precio: number;
  cantidad: number;
}

@Injectable({
  providedIn: 'root',
})
export class CarritoService {
  private apiUrl = 'http://localhost:3000/api/carrito';
  private items = new BehaviorSubject<ItemCarrito[]>([]);
  public items$ = this.items.asObservable();

  constructor(private http: HttpClient) {
    this.cargarCarrito();
  }

  agregarItem(item: ItemCarrito): void {
    const itemsActuales = this.items.value;
    const itemExistente = itemsActuales.find((i) => i.id === item.id);

    if (itemExistente) {
      itemExistente.cantidad += item.cantidad;
    } else {
      itemsActuales.push(item);
    }

    this.items.next([...itemsActuales]);
    this.guardarCarrito();
  }

  eliminarItem(id: number): void {
    const itemsActuales = this.items.value.filter((i) => i.id !== id);
    this.items.next(itemsActuales);
    this.guardarCarrito();
  }

  actualizarCantidad(id: number, cantidad: number): void {
    const itemsActuales = this.items.value;
    const item = itemsActuales.find((i) => i.id === id);

    if (item) {
      item.cantidad = cantidad;
      if (item.cantidad <= 0) {
        this.eliminarItem(id);
      } else {
        this.items.next([...itemsActuales]);
        this.guardarCarrito();
      }
    }
  }

  vaciarCarrito(): void {
    this.items.next([]);
    this.guardarCarrito();
  }

  obtenerTotal(): number {
    return this.items.value.reduce((total, item) => total + item.precio * item.cantidad, 0);
  }

  private guardarCarrito(): void {
    localStorage.setItem('carrito', JSON.stringify(this.items.value));
  }

  private cargarCarrito(): void {
    const carritoGuardado = localStorage.getItem('carrito');
    if (carritoGuardado) {
      try {
        this.items.next(JSON.parse(carritoGuardado));
      } catch {
        this.items.next([]);
      }
    }
  }
}