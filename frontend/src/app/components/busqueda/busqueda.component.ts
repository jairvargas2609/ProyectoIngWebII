import { Component, EventEmitter, Output } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';

@Component({
  selector: 'app-busqueda',
  standalone: false,
  templateUrl: './busqueda.component.html',
  styleUrls: ['./busqueda.component.css']
})
export class BusquedaComponent {
  @Output() filtrosAplicados = new EventEmitter<any>();

  formulario: FormGroup;

  constructor(private fb: FormBuilder) {
    this.formulario = this.fb.group({
      termino: [''],
      marca: [''],
      precioMin: [0],
      precioMax: [5000]
    });
  }

  aplicarFiltros(): void {
    this.filtrosAplicados.emit(this.formulario.value);
  }

  limpiarFiltros(): void {
    this.formulario.reset({
      termino: '',
      marca: '',
      precioMin: 0,
      precioMax: 5000
    });
    this.aplicarFiltros();
  }
}