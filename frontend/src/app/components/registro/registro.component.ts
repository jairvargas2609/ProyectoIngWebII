import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-registro',
  standalone: false,
  templateUrl: './registro.component.html',
  styleUrls: ['./registro.component.css']
})
export class RegistroComponent {
  formulario: FormGroup;
  cargando = false;
  error: string | null = null;
  exito: string | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.formulario = this.fb.group({
      nombre: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      contraseña: ['', [Validators.required, Validators.minLength(6)]],
      telefono: [''],
      direccion: [''],
    });
  }

  enviar(): void {
    if (this.formulario.valid) {
      this.cargando = true;
      this.error = null;

      this.authService.registro(this.formulario.value).subscribe({
        next: (respuesta) => {
          this.exito = respuesta.mensaje;
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 2000);
        },
        error: (err) => {
          this.error = err.error.error || 'Error al registrar';
          this.cargando = false;
        },
      });
    }
  }

  irALogin(): void {
    this.router.navigate(['/login']);
  }
}