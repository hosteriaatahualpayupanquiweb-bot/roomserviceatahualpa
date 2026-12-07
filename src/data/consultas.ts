import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { db, isSupabaseEnabled } from '../lib/supabase';
import {
  actualizarCategoria, actualizarEvento, actualizarHabitacion, actualizarProducto,
  cambiarEstadoPedido, checkIn, eliminarCategoria, eliminarEvento, eliminarHabitacion,
  eliminarHuesped, eliminarProducto, exportarTodo, guardarAjustes, guardarCategoria,
  guardarEvento, guardarHabitacion, guardarHuesped, guardarProducto, hacerCheckOut,
  listarAjustes, listarCatalogo, listarEstadias, listarEventos, listarHabitaciones,
  listarHuespedes, listarPedidos, obtenerPedido, registrarPedido,
  type CambioEstadoPedido,
} from './servicios';

/* ─────────────────────────── Teclas de consulta ─────────────────────────── */

export const claves = {
  catalogo: ['catalogo'] as const,
  eventos: ['eventos'] as const,
  habitaciones: ['habitaciones'] as const,
  huespedes: ['huespedes'] as const,
  estadias: ['estadias'] as const,
  pedidos: ['pedidos'] as const,
  ajustes: ['ajustes'] as const,
  pedido: (token: string) => ['pedido', token] as const,
};

export function crearClienteConsultas(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 20_000, retry: 1, refetchOnWindowFocus: true },
    },
  });
}

/* ─────────────────────────── Consultas ─────────────────────────── */

export function useCatalogo() {
  return useQuery({ queryKey: claves.catalogo, queryFn: listarCatalogo });
}
export function useEventos() {
  return useQuery({ queryKey: claves.eventos, queryFn: listarEventos });
}
export function useHabitaciones() {
  return useQuery({ queryKey: claves.habitaciones, queryFn: listarHabitaciones });
}
export function useHuespedes() {
  return useQuery({ queryKey: claves.huespedes, queryFn: listarHuespedes });
}
export function useEstadias() {
  return useQuery({ queryKey: claves.estadias, queryFn: listarEstadias });
}
export function usePedidos() {
  return useQuery({ queryKey: claves.pedidos, queryFn: listarPedidos });
}
export function useAjustes() {
  return useQuery({ queryKey: claves.ajustes, queryFn: listarAjustes });
}

/** Pedido del huésped por token: sondeo hasta entregado/cancelado. */
export function usePedido(token: string) {
  return useQuery({
    queryKey: claves.pedido(token),
    queryFn: () => obtenerPedido(token),
    refetchInterval: q => {
      const estado = q.state.data?.status;
      return estado === 'entregado' || estado === 'cancelado' ? false : 4000;
    },
  });
}

/* ─────────────────────────── Mutaciones ─────────────────────────── */

/** Mutación genérica: al terminar invalida las teclas indicadas. */
function usarMutacion<TVariables>(
  fn: (v: TVariables) => Promise<unknown>,
  clavesInvalidar: readonly (readonly unknown[])[],
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      for (const k of clavesInvalidar) qc.invalidateQueries({ queryKey: k });
    },
  });
}

export const useRegistrarPedido = () => usarMutacion(registrarPedido, [claves.pedidos]);
export const useExportarTodo = () => useMutation({ mutationFn: exportarTodo });

type CambioProducto = { id: string; cambio: Parameters<typeof actualizarProducto>[1] };
type CambioCategoria = { id: string; cambio: Parameters<typeof actualizarCategoria>[1] };
type CambioEvento = { id: string; cambio: Parameters<typeof actualizarEvento>[1] };
type CambioHabitacion = { id: string; cambio: Parameters<typeof actualizarHabitacion>[1] };
type CambioEstado = { id: string; cambio: CambioEstadoPedido };

export const useGuardarCategoria = () => usarMutacion(guardarCategoria, [claves.catalogo]);
export const useActualizarCategoria = () => usarMutacion((v: CambioCategoria) => actualizarCategoria(v.id, v.cambio), [claves.catalogo]);
export const useEliminarCategoria = () => usarMutacion(eliminarCategoria, [claves.catalogo]);
export const useGuardarProducto = () => usarMutacion(guardarProducto, [claves.catalogo]);
export const useActualizarProducto = () => usarMutacion((v: CambioProducto) => actualizarProducto(v.id, v.cambio), [claves.catalogo]);
export const useEliminarProducto = () => usarMutacion(eliminarProducto, [claves.catalogo]);

export const useGuardarEvento = () => usarMutacion(guardarEvento, [claves.eventos]);
export const useActualizarEvento = () => usarMutacion((v: CambioEvento) => actualizarEvento(v.id, v.cambio), [claves.eventos]);
export const useEliminarEvento = () => usarMutacion(eliminarEvento, [claves.eventos]);

export const useGuardarHabitacion = () => usarMutacion(guardarHabitacion, [claves.habitaciones]);
export const useActualizarHabitacion = () => usarMutacion((v: CambioHabitacion) => actualizarHabitacion(v.id, v.cambio), [claves.habitaciones, claves.estadias]);
export const useEliminarHabitacion = () => usarMutacion(eliminarHabitacion, [claves.habitaciones]);

export const useGuardarHuesped = () => usarMutacion(guardarHuesped, [claves.huespedes]);
export const useEliminarHuesped = () => usarMutacion(eliminarHuesped, [claves.huespedes]);

export const useCheckIn = () => usarMutacion(checkIn, [claves.habitaciones, claves.huespedes, claves.estadias]);
export const useCheckOut = () => usarMutacion(hacerCheckOut, [claves.habitaciones, claves.estadias]);

export const useCambiarEstadoPedido = () => usarMutacion((v: CambioEstado) => cambiarEstadoPedido(v.id, v.cambio), [claves.pedidos]);

export const useGuardarAjustes = () => usarMutacion(guardarAjustes, [claves.ajustes]);

/* ─────────────────────────── Tiempo real ─────────────────────────── */

const TABLA_CLAVE: Record<string, readonly (readonly unknown[])[]> = {
  categorias: [claves.catalogo],
  categoria_traduccion: [claves.catalogo],
  productos: [claves.catalogo],
  producto_traduccion: [claves.catalogo],
  producto_modificadores: [claves.catalogo],
  modificadores: [claves.catalogo],
  modificador_traduccion: [claves.catalogo],
  eventos: [claves.eventos],
  evento_traduccion: [claves.eventos],
  habitaciones: [claves.habitaciones],
  huespedes: [claves.huespedes],
  estadias: [claves.estadias],
  pedidos: [claves.pedidos],
  pedido_items: [claves.pedidos],
  ajustes: [claves.ajustes],
  ajuste_traduccion: [claves.ajustes],
};

/** Invalida consultas cuando Postgres avisa cambios (varios admins en vivo, sin polls). */
export function useTiempoReal() {
  const qc = useQueryClient();
  useEffect(() => {
    if (!isSupabaseEnabled) return;
    const canal = db()
      .channel('panel-admin')
      .on('postgres_changes', { event: '*', schema: 'public' }, payload => {
        const afectadas = TABLA_CLAVE[payload.table];
        if (afectadas) for (const k of afectadas) qc.invalidateQueries({ queryKey: k });
      })
      .subscribe();
    return () => { void db().removeChannel(canal); };
  }, [qc]);
}
