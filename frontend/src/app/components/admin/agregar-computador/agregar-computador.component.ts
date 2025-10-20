import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { ProductoService, Computador } from '../../../services/producto.service';

@Component({
  selector: 'app-agregar-computador',
  templateUrl: './agregar-computador.component.html',
  styleUrls: ['./agregar-computador.component.css'],
  standalone: false
})
export class AgregarComputadorComponent implements OnInit {
  formulario: FormGroup;
  cargando = false;
  error: string | null = null;
  exito: string | null = null;
  editando = false;
  computadorId: number | null = null;

  constructor(
    private fb: FormBuilder,
    private productoService: ProductoService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.formulario = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      descripcion: [''],
      marca: ['', Validators.required],
      modelo: [''],
      precio: ['', [Validators.required, Validators.min(0)]],
      procesador: [''],
      ram: [''],
      almacenamiento: [''],
      pantalla: [''],
      stock: [0, [Validators.required, Validators.min(0)]],
      imagen_url: ['']
    });
  }

  ngOnInit(): void {
    // Verificar si estamos editando
    this.route.params.subscribe(params => {
      if (params['id']) {
        this.editando = true;
        this.computadorId = params['id'];
        this.cargarComputador(params['id']);
      }
    });
  }

  cargarComputador(id: number): void {
    this.cargando = true;
    this.productoService.obtenerComputadorPorId(id).subscribe({
      next: (computador) => {
        this.formulario.patchValue(computador);
        this.cargando = false;
      },
      error: (err) => {
        this.error = 'Error al cargar el computador';
        this.cargando = false;
      }
    });
  }

  enviar(): void {
    if (this.formulario.valid) {
      this.cargando = true;
      this.error = null;
      this.exito = null;

      const datos = this.formulario.value;

      if (this.editando && this.computadorId) {
        // Actualizar
        this.productoService.actualizarComputador(this.computadorId, datos).subscribe({
          next: (respuesta) => {
            this.exito = 'Computador actualizado exitosamente';
            this.cargando = false;
            setTimeout(() => {
              this.router.navigate(['/dashboard']);
            }, 2000);
          },
          error: (err) => {
            this.error = err.error.error || 'Error al actualizar';
            this.cargando = false;
          }
        });
      } else {
        // Crear
        this.productoService.crearComputador(datos).subscribe({
          next: (respuesta) => {
            this.exito = 'Computador agregado exitosamente';
            this.formulario.reset();
            this.cargando = false;
            setTimeout(() => {
              this.router.navigate(['/dashboard']);
            }, 2000);
          },
          error: (err) => {
            this.error = err.error.error || 'Error al agregar';
            this.cargando = false;
          }
        });
      }
    }
  }

  cancelar(): void {
    this.router.navigate(['/dashboard']);
  }
}