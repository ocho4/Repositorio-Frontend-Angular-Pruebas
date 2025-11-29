import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTabsModule } from '@angular/material/tabs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';

import { NavbarComponent } from '../../components/navbar/navbar.component';
import { RecursoService } from '../../services/recurso.service';
import { AuthService } from '../../services/auth.service';
import { RecursoDialogComponent } from '../../components/recurso-dialog/recurso-dialog.component';

@Component({
  selector: 'app-recursos',
  standalone: true,
  imports: [
    CommonModule, MatTabsModule, MatCardModule, MatButtonModule, 
    MatIconModule, MatDialogModule, MatSnackBarModule, MatTooltipModule,
    NavbarComponent
  ],
  templateUrl: './recursos.component.html',
  styleUrls: ['./recursos.component.css']
})
export class RecursosComponent implements OnInit {
  private recService = inject(RecursoService);
  private authService = inject(AuthService);
  private dialog = inject(MatDialog);
  private snack = inject(MatSnackBar);

  recursosTodos: any[] = [];
  recursosFavoritos: any[] = [];
  
  userId = this.authService.getCurrentUserId();
  rolId = Number(localStorage.getItem('rolId')); // 1: Fam, 2: Prof, 3: Admin

  ngOnInit() {
    this.cargarTodos();
    if (this.userId) {
      this.cargarFavoritos();
    }
  }

  cargarTodos() {
    this.recService.listarTodos().subscribe(data => this.recursosTodos = data);
  }

  cargarFavoritos() {
    if (!this.userId) return;
    this.recService.listarFavoritos(this.userId).subscribe(data => this.recursosFavoritos = data);
  }

  // --- PERMISOS ---
  get puedeCrear(): boolean { return this.rolId === 2 || this.rolId === 3; } // Prof o Admin

  esMio(rec: any): boolean { return rec.usuarioId === this.userId; }

  puedeEliminar(rec: any): boolean {
    return this.rolId === 3 || (this.rolId === 2 && this.esMio(rec)); // Admin o Dueño
  }

  esFavorito(recId: number): boolean {
    return this.recursosFavoritos.some(r => r.id === recId);
  }

  // --- ACCIONES ---

  toggleFavorito(rec: any) {
    if (!this.userId) return;

    if (this.esFavorito(rec.id)) {
      // Quitar
      this.recService.eliminarFavorito(this.userId, rec.id).subscribe({
        next: () => {
          this.snack.open('Eliminado de favoritos', 'OK', {duration: 2000});
          this.cargarFavoritos(); // Recargar lista favs
        },
        error: () => this.snack.open('Error al quitar favorito', 'Cerrar')
      });
    } else {
      // Agregar
      this.recService.agregarFavorito(this.userId, rec.id).subscribe({
        next: () => {
          this.snack.open('¡Agregado a favoritos!', 'OK', {duration: 2000});
          this.cargarFavoritos();
        },
        error: () => this.snack.open('Error al agregar favorito', 'Cerrar')
      });
    }
  }

  crear() {
    const ref = this.dialog.open(RecursoDialogComponent, { width: '500px' });
    ref.afterClosed().subscribe(res => {
      if (res && this.userId) {
        // DTO plano para el backend
        const nuevo = {
          titulo: res.titulo,
          descripcion: res.descripcion,
          usuarioId: this.userId,
          categoriaId: res.categoriaId
        };

        this.recService.crear(nuevo).subscribe({
          next: () => {
            this.snack.open('Recurso creado', 'OK', {duration: 3000});
            this.cargarTodos();
          },
          error: () => this.snack.open('Error al crear', 'Cerrar')
        });
      }
    });
  }

  editar(rec: any) {
    const ref = this.dialog.open(RecursoDialogComponent, { width: '500px', data: rec });
    ref.afterClosed().subscribe(res => {
      if (res) {
        const editado = {
          ...rec,
          titulo: res.titulo,
          descripcion: res.descripcion,
          categoriaId: res.categoriaId
        };
        this.recService.actualizar(rec.id, editado).subscribe({
          next: () => {
            this.snack.open('Actualizado', 'OK', {duration: 3000});
            this.cargarTodos();
            this.cargarFavoritos();
          },
          error: () => this.snack.open('Error al editar', 'Cerrar')
        });
      }
    });
  }

  eliminar(id: number) {
    if (confirm('¿Eliminar recurso permanentemente?')) {
      this.recService.eliminar(id).subscribe({
        next: () => {
          this.snack.open('Eliminado', 'OK');
          this.cargarTodos();
          this.cargarFavoritos();
        },
        error: () => this.snack.open('Error al eliminar', 'Cerrar')
      });
    }
  }
}