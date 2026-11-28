"use client";

import { useEffect } from "react";
import { iniciarEscenas } from "./motorEscenas";

/** Arranca las escenas animadas de la presentación al montar y las detiene al salir. */
export default function Escenas() {
  useEffect(() => iniciarEscenas(), []);
  return null;
}
