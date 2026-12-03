import { DestroyRef, Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import type { FirebaseApp } from 'firebase/app';
import type { Firestore } from 'firebase/firestore';

import { environment } from '../../environments/environment';
import { firebaseConfigValida } from './firebase-config';
import {
  guardarConfigLocal,
  guardarDiaLocal,
  guardarNombreLocal,
  leerConfigLocal,
  leerDiaLocal,
  leerNombreLocal,
} from './local';
import { cruceCamara, stockInicial } from './calculos';
import { mensajeError } from './mensaje-error';
import {
  NAVE_IDS,
  actualizadoDe,
  registrarResponsable,
  calcularConteo,
  diaVacio,
  esHora,
  fechaAnterior,
  hoyISO,
  navesPorDefecto,
  normalizarDia,
  normalizarNaves,
  type CampoConteo,
  type ConfigNaves,
  type DiaProduccion,
  type Hora,
  type NaveConfig,
  type NaveId,
} from './modelo';

export type EstadoSync =
  'local' | 'conectando' | 'pendiente' | 'guardando' | 'guardado' | 'sincronizado' | 'error';

const DEBOUNCE_MS = 700;
const REINTENTO_MS = 4000;
const FECHA_INICIAL = hoyISO();

type ModuloFirestore = typeof import('firebase/firestore');

/** Las pruebas lo ponen en false para no abrir sesión ni red. */
export const CONECTAR_FIREBASE = new InjectionToken<boolean>('CONECTAR_FIREBASE', {
  providedIn: 'root',
  factory: () => true,
});

@Injectable({ providedIn: 'root' })
export class ProduccionService {
  private readonly destroyRef = inject(DestroyRef);
  private readonly conectarFirebase = inject(CONECTAR_FIREBASE);

  readonly configIncompleta = !firebaseConfigValida();
  readonly fecha = signal(FECHA_INICIAL);
  readonly dia = signal<DiaProduccion>(diaVacio(FECHA_INICIAL));
  readonly naves = signal<NaveConfig[]>(navesPorDefecto());
  readonly estado = signal<EstadoSync>(this.configIncompleta ? 'local' : 'conectando');
  readonly detalleError = signal('');
  readonly avisoAuth = signal('');
  readonly nombre = signal(leerNombreLocal());

  readonly estadoTexto = computed(() => {
    switch (this.estado()) {
      case 'conectando':
        return 'Conectando…';
      case 'pendiente':
        return 'Cambios sin guardar';
      case 'guardando':
        return 'Guardando…';
      case 'guardado':
        return 'Guardado';
      case 'sincronizado':
        return 'Sincronizado';
      case 'error':
        return 'Sin sincronizar';
      default:
        return 'Guardado en este dispositivo';
    }
  });

  private db: Firestore | null = null;
  private fs: ModuloFirestore | null = null;
  private configActualizadoEn = '';
  private diaGen = 0;
  private savedDiaGen = 0;
  private configGen = 0;
  private savedConfigGen = 0;
  private diaTimer: ReturnType<typeof setTimeout> | null = null;
  private configTimer: ReturnType<typeof setTimeout> | null = null;
  private unsubDia: (() => void) | undefined;
  private unsubConfig: (() => void) | undefined;

  constructor() {
    const configLocal = leerConfigLocal();
    if (configLocal) {
      this.naves.set(configLocal.naves);
      this.configActualizadoEn = configLocal.actualizadoEn;
    }
    const diaLocal = leerDiaLocal(this.fecha());
    if (diaLocal) this.dia.set(diaLocal);

    const alOcultar = () => {
      if (document.visibilityState === 'hidden') this.flush();
    };
    const alSalir = () => this.flush();
    document.addEventListener('visibilitychange', alOcultar);
    window.addEventListener('beforeunload', alSalir);
    this.destroyRef.onDestroy(() => {
      document.removeEventListener('visibilitychange', alOcultar);
      window.removeEventListener('beforeunload', alSalir);
      this.cancelarDia();
      this.cancelarConfig();
      this.unsubDia?.();
      this.unsubConfig?.();
    });

    void this.conectar();
  }

  setFecha(fecha: string): void {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha === this.fecha()) return;
    void this.cambiarFecha(fecha);
  }

  setHoraCierre(hora: string): void {
    if (!esHora(hora) || hora === this.dia().horaCierre) return;
    this.editarDia((dia) => ({ ...dia, horaCierre: hora }));
  }

  setStockAyer(valor: number | null): void {
    const stock = valor == null ? 0 : valor;
    if (this.dia().stockAyer === stock && this.dia().stockAyerManual) return;
    this.editarDia((dia) => ({ ...dia, stockAyer: stock, stockAyerManual: true }));
  }

  setRecuentoReal(hora: Hora, valor: number | null): void {
    this.editarDia((dia) => {
      if (dia.camara.horas[hora].recuentoReal === valor) return dia;
      return {
        ...dia,
        camara: {
          horas: {
            ...dia.camara.horas,
            [hora]: { ...dia.camara.horas[hora], recuentoReal: valor },
          },
        },
      };
    });
  }

  /** Suma la diferencia a los huevos añadidos de esa nave, para que buenos y cámara sigan iguales. */
  aplicarDesfase(naveId: NaveId, hora: Hora): void {
    const diferencia = cruceCamara(this.dia(), hora).diferencia;
    if (diferencia == null || diferencia === 0) return;
    const actual = this.dia().camara.horas[hora].naves[naveId].ajuste ?? 0;
    this.fijarAjusteNave(naveId, hora, actual + diferencia);
  }

  fijarAjusteNave(naveId: NaveId, hora: Hora, ajuste: number | null): void {
    const valor = ajuste === 0 ? null : ajuste;
    this.editarDia((dia) => this.conAjusteEnNave(dia, naveId, hora, valor));
  }

  quitarAjustesHora(hora: Hora): void {
    this.editarDia((dia) => {
      let siguiente = dia;
      for (const id of NAVE_IDS) {
        if (siguiente.camara.horas[hora].naves[id].ajuste != null) {
          siguiente = this.conAjusteEnNave(siguiente, id, hora, null);
        }
      }
      return siguiente;
    });
  }

  private conAjusteEnNave(
    dia: DiaProduccion,
    naveId: NaveId,
    hora: Hora,
    ajuste: number | null,
  ): DiaProduccion {
    const celda = dia.camara.horas[hora].naves[naveId];
    const anterior = celda.ajuste ?? 0;
    const nuevo = ajuste ?? 0;
    const delta = nuevo - anterior;
    if (delta === 0 && celda.ajuste === ajuste) return dia;
    const conteo = dia.naves[naveId].horas[hora];
    const anadidos = (conteo.anadidos ?? 0) + delta;
    const siguiente = calcularConteo({ ...conteo, anadidos });
    const cantidad = siguiente.buenos == null ? null : Math.max(0, siguiente.buenos);
    return {
      ...dia,
      naves: {
        ...dia.naves,
        [naveId]: {
          horas: {
            ...dia.naves[naveId].horas,
            [hora]: siguiente,
          },
        },
      },
      camara: {
        horas: {
          ...dia.camara.horas,
          [hora]: {
            ...dia.camara.horas[hora],
            naves: {
              ...dia.camara.horas[hora].naves,
              [naveId]: { ...celda, cantidad, ajuste },
            },
          },
        },
      },
    };
  }

  setLote(valor: string): void {
    const texto = valor.trim().slice(0, 40);
    if (texto === this.dia().lote) return;
    this.editarDia((dia) => ({ ...dia, lote: texto }));
  }

  setPeriodo(valor: string): void {
    const texto = valor.trim().slice(0, 40);
    if (texto === this.dia().periodo) return;
    this.editarDia((dia) => ({ ...dia, periodo: texto }));
  }

  setAjuste(valor: number | null): void {
    if (valor === this.dia().ajuste) return;
    this.editarDia((dia) => ({ ...dia, ajuste: valor }));
  }

  fijarNombre(nombre: string): void {
    const limpio = nombre.trim().slice(0, 40);
    if (!limpio) return;
    const yaHabiaDatos = this.dia().actualizadoEn !== '';
    this.nombre.set(limpio);
    guardarNombreLocal(limpio);
    this.dia.update((dia) => ({ ...dia, nombre: limpio }));
    if (yaHabiaDatos) this.marcarDia();
  }

  olvidarNombre(): void {
    this.nombre.set('');
    guardarNombreLocal('');
  }

  /** Marca que los huevos buenos de esa nave y hora ya se revisaron. */
  confirmarAnomalia(naveId: NaveId, hora: Hora, buenos: number): void {
    this.editarDia((dia) => {
      const actual = dia.camara.horas[hora].naves[naveId];
      if (actual.anomaliaOk === buenos) return dia;
      return this.conCelda(dia, hora, naveId, { ...actual, anomaliaOk: buenos });
    });
  }

  actualizarConteo(naveId: NaveId, hora: Hora, campo: CampoConteo, valor: number | null): void {
    this.editarDia((dia) => {
      const actual = dia.naves[naveId].horas[hora];
      const siguiente = calcularConteo({ ...actual, [campo]: valor });
      const cantidad = siguiente.buenos == null ? null : Math.max(0, siguiente.buenos);
      const celda = dia.camara.horas[hora].naves[naveId];
      if (
        actual[campo] === valor &&
        actual.totales === siguiente.totales &&
        actual.buenos === siguiente.buenos &&
        celda.cantidad === cantidad
      ) {
        return dia;
      }
      return {
        ...dia,
        naves: {
          ...dia.naves,
          [naveId]: {
            horas: {
              ...dia.naves[naveId].horas,
              [hora]: siguiente,
            },
          },
        },
        camara: {
          horas: {
            ...dia.camara.horas,
            [hora]: {
              ...dia.camara.horas[hora],
              naves: {
                ...dia.camara.horas[hora].naves,
                [naveId]: { ...celda, cantidad },
              },
            },
          },
        },
      };
    });
  }

  actualizarCantidad(naveId: NaveId, hora: Hora, valor: number | null): void {
    this.editarDia((dia) => {
      const actual = dia.camara.horas[hora].naves[naveId];
      if (actual.cantidad === valor) return dia;
      return this.conCelda(dia, hora, naveId, { ...actual, cantidad: valor });
    });
  }

  /** Fija el responsable de esa nave y hora. Si ya hay uno, no se cambia. */
  actualizarResponsableNave(naveId: NaveId, hora: Hora, responsable: string): void {
    this.editarDia((dia) => {
      const actual = dia.camara.horas[hora].naves[naveId];
      const anotado = registrarResponsable(actual.historial, actual.responsable, responsable, 'registro');
      if (!anotado) return dia;
      return this.conCelda(dia, hora, naveId, { ...actual, ...anotado });
    });
  }

  /** Fija el responsable de cámara de esa hora. Si ya hay uno, no se cambia. */
  actualizarResponsableCamara(hora: Hora, responsable: string): void {
    this.editarDia((dia) => {
      const fila = dia.camara.horas[hora];
      const anotado = registrarResponsable(fila.historial, fila.responsableCamara, responsable, 'registro');
      if (!anotado) return dia;
      return {
        ...dia,
        camara: {
          horas: {
            ...dia.camara.horas,
            [hora]: { ...fila, responsableCamara: anotado.responsable, historial: anotado.historial },
          },
        },
      };
    });
  }

  /** Anota quién desbloqueó esa nave y hora, conservando al responsable anterior. */
  anotarDesbloqueoNave(naveId: NaveId, hora: Hora, nombre: string): void {
    this.editarDia((dia) => {
      const actual = dia.camara.horas[hora].naves[naveId];
      const anotado = registrarResponsable(actual.historial, actual.responsable, nombre, 'desbloqueo');
      if (!anotado) return dia;
      return this.conCelda(dia, hora, naveId, { ...actual, ...anotado });
    });
  }

  /** Anota quién desbloqueó la hora en cámara y en cada nave, sin borrar nombres previos. */
  anotarDesbloqueoCamara(hora: Hora, nombre: string): void {
    this.editarDia((dia) => {
      const fila = dia.camara.horas[hora];
      const camara = registrarResponsable(fila.historial, fila.responsableCamara, nombre, 'desbloqueo');
      const naves = { ...fila.naves };
      let cambio = camara != null;
      for (const id of NAVE_IDS) {
        const anotado = registrarResponsable(naves[id].historial, naves[id].responsable, nombre, 'desbloqueo');
        if (!anotado) continue;
        cambio = true;
        naves[id] = { ...naves[id], ...anotado };
      }
      if (!cambio) return dia;
      return {
        ...dia,
        camara: {
          horas: {
            ...dia.camara.horas,
            [hora]: {
              ...fila,
              responsableCamara: camara?.responsable ?? fila.responsableCamara,
              historial: camara?.historial ?? fila.historial,
              naves,
            },
          },
        },
      };
    });
  }

  renombrarNave(id: NaveId, nombre: string): void {
    const limpio = nombre.trim().slice(0, 40);
    if (!limpio) return;
    const actual = this.naves().find((nave) => nave.id === id);
    if (!actual || actual.nombre === limpio) return;
    this.naves.update((lista) =>
      lista.map((nave) => (nave.id === id ? { ...nave, nombre: limpio } : nave)),
    );
    this.configActualizadoEn = new Date().toISOString();
    this.marcarConfig();
  }

  flush(): void {
    this.cancelarDia();
    this.cancelarConfig();
    if (this.diaGen !== this.savedDiaGen) void this.persistirDia();
    if (this.configGen !== this.savedConfigGen) void this.persistirConfig();
  }

  private async conectar(): Promise<void> {
    if (!this.conectarFirebase || !firebaseConfigValida()) {
      this.estado.set('local');
      return;
    }
    this.estado.set('conectando');
    try {
      const { initializeApp } = await import('firebase/app');
      const firestore = await import('firebase/firestore');
      const app: FirebaseApp = initializeApp(environment.firebase);
      await this.activarAnalytics(app);
      this.fs = firestore;
      this.db = this.abrirFirestore(app, firestore);
      this.avisoAuth.set('');
      this.escucharConfig();
      this.escucharDia(this.fecha());
    } catch (error) {
      console.error(error);
      this.db = null;
      this.fs = null;
      this.avisoAuth.set(mensajeError(error));
      this.estado.set('local');
    }
  }

  private async activarAnalytics(app: FirebaseApp): Promise<void> {
    try {
      const { getAnalytics, isSupported } = await import('firebase/analytics');
      if (await isSupported()) getAnalytics(app);
    } catch (error) {
      console.error(error);
    }
  }

  private abrirFirestore(app: FirebaseApp, fs: ModuloFirestore): Firestore {
    try {
      return fs.initializeFirestore(app, {
        localCache: fs.persistentLocalCache({
          tabManager: fs.persistentMultipleTabManager(),
        }),
      });
    } catch (error) {
      console.error(error);
      return fs.getFirestore(app);
    }
  }

  private async cambiarFecha(fecha: string): Promise<void> {
    this.cancelarDia();
    if (this.diaGen !== this.savedDiaGen) await this.persistirDia();
    this.fecha.set(fecha);
    this.diaGen = 0;
    this.savedDiaGen = 0;
    this.detalleError.set('');
    this.dia.set(leerDiaLocal(fecha) ?? diaVacio(fecha));
    this.unsubDia?.();
    this.unsubDia = undefined;
    if (this.db && this.fs) this.escucharDia(fecha);
    else {
      this.estado.set('local');
      void this.asegurarStockAyer(fecha);
    }
  }

  private async asegurarStockAyer(fecha: string): Promise<void> {
    if (this.fecha() !== fecha || this.dia().stockAyerManual) return;
    const anterior = fechaAnterior(fecha);
    let ayer: ReturnType<typeof normalizarDia> | null = null;
    if (this.db && this.fs) {
      try {
        const snap = await this.fs.getDoc(this.fs.doc(this.db, 'produccionDiaria', anterior));
        if (snap.exists()) ayer = normalizarDia(anterior, snap.data());
      } catch (error) {
        console.error(error);
        return;
      }
    }
    if (this.fecha() !== fecha || this.dia().stockAyerManual) return;
    const stock = stockInicial(this.dia(), ayer);
    if (this.dia().stockAyer === stock) return;
    this.editarDia((dia) => ({ ...dia, stockAyer: stock, stockAyerManual: false }));
  }

  private escucharDia(fecha: string): void {
    if (!this.db || !this.fs) return;
    this.unsubDia?.();
    const referencia = this.fs.doc(this.db, 'produccionDiaria', fecha);
    this.unsubDia = this.fs.onSnapshot(
      referencia,
      (snap) => {
        if (this.fecha() !== fecha || this.diaGen !== this.savedDiaGen) return;
        if (!snap.exists()) {
          const local = leerDiaLocal(fecha);
          if (local?.actualizadoEn) {
            this.dia.set(local);
            this.diaGen += 1;
            this.programarDia();
          } else {
            this.estado.set('sincronizado');
          }
          void this.asegurarStockAyer(fecha);
          return;
        }
        const remoto = normalizarDia(fecha, snap.data());
        const local = leerDiaLocal(fecha);
        if (local && local.actualizadoEn > remoto.actualizadoEn) {
          this.dia.set(local);
          this.diaGen += 1;
          this.programarDia();
          void this.asegurarStockAyer(fecha);
          return;
        }
        this.dia.set(remoto);
        guardarDiaLocal(remoto);
        this.detalleError.set('');
        this.estado.set('sincronizado');
        void this.asegurarStockAyer(fecha);
      },
      (error) => {
        console.error(error);
        this.detalleError.set(mensajeError(error));
        this.estado.set('error');
      },
    );
  }

  private escucharConfig(): void {
    if (!this.db || !this.fs) return;
    const referencia = this.fs.doc(this.db, 'configuracion', 'naves');
    this.unsubConfig?.();
    this.unsubConfig = this.fs.onSnapshot(
      referencia,
      (snap) => {
        if (this.configGen !== this.savedConfigGen) return;
        if (!snap.exists()) {
          if (this.configActualizadoEn) {
            this.configGen += 1;
            this.programarConfig();
          }
          return;
        }
        const data = snap.data();
        const remotoEn = actualizadoDe(data);
        if (this.configActualizadoEn > remotoEn) {
          this.configGen += 1;
          this.programarConfig();
          return;
        }
        this.naves.set(normalizarNaves(data));
        this.configActualizadoEn = remotoEn;
        guardarConfigLocal(this.configActual());
      },
      (error) => {
        console.error(error);
        this.detalleError.set(mensajeError(error));
        this.estado.set('error');
      },
    );
  }

  private editarDia(cambiar: (dia: DiaProduccion) => DiaProduccion): void {
    const actualizadoEn = new Date().toISOString();
    let cambio = false;
    this.dia.update((dia) => {
      const siguiente = cambiar(dia);
      if (siguiente === dia) return dia;
      cambio = true;
      return { ...siguiente, fecha: this.fecha(), nombre: this.nombre(), actualizadoEn };
    });
    if (cambio) this.marcarDia();
  }

  private conCelda(
    dia: DiaProduccion,
    hora: Hora,
    naveId: NaveId,
    celda: DiaProduccion['camara']['horas'][Hora]['naves'][NaveId],
  ): DiaProduccion {
    return {
      ...dia,
      camara: {
        horas: {
          ...dia.camara.horas,
          [hora]: {
            ...dia.camara.horas[hora],
            naves: { ...dia.camara.horas[hora].naves, [naveId]: celda },
          },
        },
      },
    };
  }

  private marcarDia(): void {
    this.diaGen += 1;
    guardarDiaLocal(this.dia());
    if (!this.db) {
      this.savedDiaGen = this.diaGen;
      this.estado.set('local');
      return;
    }
    this.detalleError.set('');
    this.estado.set('pendiente');
    this.programarDia();
  }

  private marcarConfig(): void {
    this.configGen += 1;
    guardarConfigLocal(this.configActual());
    if (!this.db) {
      this.savedConfigGen = this.configGen;
      return;
    }
    this.programarConfig();
  }

  private configActual(): ConfigNaves {
    return { naves: this.naves(), actualizadoEn: this.configActualizadoEn };
  }

  private programarDia(): void {
    this.cancelarDia();
    this.diaTimer = setTimeout(() => void this.persistirDia(), DEBOUNCE_MS);
  }

  private programarConfig(): void {
    this.cancelarConfig();
    this.configTimer = setTimeout(() => void this.persistirConfig(), DEBOUNCE_MS);
  }

  private cancelarDia(): void {
    if (this.diaTimer) clearTimeout(this.diaTimer);
    this.diaTimer = null;
  }

  private cancelarConfig(): void {
    if (this.configTimer) clearTimeout(this.configTimer);
    this.configTimer = null;
  }

  private async persistirDia(): Promise<void> {
    const gen = this.diaGen;
    const fecha = this.fecha();
    const dia = this.dia();
    guardarDiaLocal(dia);
    if (!this.db || !this.fs) {
      if (this.fecha() === fecha) {
        this.savedDiaGen = gen;
        this.estado.set('local');
      }
      return;
    }
    this.estado.set('guardando');
    try {
      await this.fs.setDoc(this.fs.doc(this.db, 'produccionDiaria', fecha), dia);
      if (this.fecha() === fecha && this.diaGen === gen) {
        this.savedDiaGen = gen;
        this.detalleError.set('');
        this.estado.set('guardado');
      }
    } catch (error) {
      console.error(error);
      if (this.fecha() !== fecha) return;
      this.detalleError.set(mensajeError(error));
      this.estado.set('error');
      this.diaTimer = setTimeout(() => {
        if (this.fecha() === fecha && this.diaGen !== this.savedDiaGen) void this.persistirDia();
      }, REINTENTO_MS);
    }
  }

  private async persistirConfig(): Promise<void> {
    const gen = this.configGen;
    const config = this.configActual();
    guardarConfigLocal(config);
    if (!this.db || !this.fs) {
      this.savedConfigGen = gen;
      return;
    }
    try {
      await this.fs.setDoc(this.fs.doc(this.db, 'configuracion', 'naves'), config);
      if (this.configGen === gen) this.savedConfigGen = gen;
    } catch (error) {
      console.error(error);
      this.detalleError.set(mensajeError(error));
      this.estado.set('error');
      this.configTimer = setTimeout(() => {
        if (this.configGen !== this.savedConfigGen) void this.persistirConfig();
      }, REINTENTO_MS);
    }
  }
}
