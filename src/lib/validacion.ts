import { ErrorUsuario, s } from "./api";

const PROHIBIDOS_CATEGORIA = /["'?#$&%^]/;

export function validarNombreCategoria(v: unknown) {
  const nombre = s(v, 30).toUpperCase();
  if (!nombre) throw new ErrorUsuario("Ingresa el nombre de la categoria");
  if (PROHIBIDOS_CATEGORIA.test(nombre)) throw new ErrorUsuario("Los Caracteres especiales no son permitidos ( \" ' ? # $ & % ^ )");
  return nombre;
}
