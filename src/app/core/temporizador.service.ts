import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import type { FirebaseApp } from 'firebase/app';
import type { Firestore } from 'firebase/firestore';

import { environment } from '../../environments/environment';
import { firebaseConfigValida } from './firebase-config';
import { CONECTAR_FIREBASE } from './produccion.service';
import {
  desactivarTemporizador,
  iniciarTemporizador,
  normalizarTemporizador,
  temporizadorEnReposo,
  vistaTemporizador,
  type TemporizadorDoc,
} from './temporizador';

type ModuloFirestore = typeof import('firebase/firestore');

@Injectable({ providedIn: 'root' })
export class TemporizadorService {
  private readonly conectarFirebase = inject(CONECTAR_FIREBASE);
  private readonly destroyRef = inject(DestroyRef);
  private readonly doc = signal<TemporizadorDoc>(temporizadorEnReposo());
  private readonly reloj = signal(Date.now());

  readonly vista = computed(() => vistaTemporizador(this.doc(), this.reloj()));

  private db: Firestore | null = null;
  private fs: ModuloFirestore | null = null;
  private unsub: (() => void) | undefined;

  constructor() {
    effect((onCleanup) => {
      if (!this.doc().active) return;
      this.reloj.set(Date.now());
      const id = setInterval(() => this.reloj.set(Date.now()), 250);
      onCleanup(() => clearInterval(id));
    });
    if (this.conectarFirebase && firebaseConfigValida()) void this.conectar();
    this.destroyRef.onDestroy(() => this.unsub?.());
  }

  iniciar(nombre: string): void {
    this.publicar(iniciarTemporizador(Date.now(), nombre));
  }

  reiniciar(nombre: string): void {
    this.iniciar(nombre);
  }

  desactivar(): void {
    this.publicar(desactivarTemporizador());
  }

  /** Aplica un documento remoto. Las pruebas sincronizan sin abrir Firestore. */
  aplicarRemoto(raw: unknown): void {
    this.doc.set(normalizarTemporizador(raw));
    this.reloj.set(Date.now());
  }

  private publicar(doc: TemporizadorDoc): void {
    this.doc.set(doc);
    this.reloj.set(Date.now());
    void this.guardar(doc);
  }

  private async conectar(): Promise<void> {
    try {
      const { initializeApp } = await import('firebase/app');
      const firestore = await import('firebase/firestore');
      const app: FirebaseApp = initializeApp(environment.firebase);
      this.fs = firestore;
      this.db = this.abrir(app, firestore);
      const ref = firestore.doc(this.db, 'estado', 'temporizador');
      this.unsub = firestore.onSnapshot(ref, (snap) => {
        this.aplicarRemoto(snap.exists() ? snap.data() : null);
      });
    } catch (error) {
      console.error(error);
    }
  }

  private abrir(app: FirebaseApp, fs: ModuloFirestore): Firestore {
    try {
      return fs.initializeFirestore(app, {
        localCache: fs.persistentLocalCache({
          tabManager: fs.persistentMultipleTabManager(),
        }),
      });
    } catch {
      return fs.getFirestore(app);
    }
  }

  private async guardar(doc: TemporizadorDoc): Promise<void> {
    if (!this.db || !this.fs) return;
    try {
      await this.fs.setDoc(this.fs.doc(this.db, 'estado', 'temporizador'), doc);
    } catch (error) {
      console.error(error);
    }
  }

}
