"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import Ventana from "./Ventana";

type Tipo = "info" | "pregunta" | "advertencia" | "error";

interface Peticion {
  id: number;
  tipo: Tipo;
  titulo: string;
  texto: ReactNode;
  botones: string[];
  entrada?: { valor: string; password?: boolean };
  resolver: (r: { boton: number; valor?: string }) => void;
}

interface Api {
  /** JOptionPane.showMessageDialog */
  mensaje: (texto: ReactNode, opciones?: { titulo?: string; tipo?: Tipo }) => Promise<void>;
  /** JOptionPane.showConfirmDialog (Yes/No) → true si Yes */
  confirmar: (texto: ReactNode, titulo?: string) => Promise<boolean>;
  /** JOptionPane.showInputDialog → texto o null si se cancela */
  entrada: (texto: ReactNode, opciones?: { titulo?: string; valor?: string; password?: boolean }) => Promise<string | null>;
}

const Ctx = createContext<Api | null>(null);

export function useMensajes() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useMensajes fuera de <ProveedorMensajes>");
  return c;
}

function IconoTipo({ tipo }: { tipo: Tipo }) {
  if (tipo === "advertencia") {
    return (
      <svg width="32" height="32" viewBox="0 0 32 32"><path d="M16 3 L30 28 H2 Z" fill="#f2b705" stroke="#d49d00" strokeLinejoin="round" />
        <rect x="14.6" y="11" width="2.8" height="9" rx="1" fill="#fff" /><circle cx="16" cy="23.5" r="1.7" fill="#fff" /></svg>
    );
  }
  const color = tipo === "error" ? "#e5484d" : "#3c9be4";
  return (
    <svg width="32" height="32" viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="15" fill={color} />
      {tipo === "info" && (<><rect x="14.5" y="13" width="3" height="11" rx="1" fill="#fff" /><circle cx="16" cy="8.5" r="2" fill="#fff" /></>)}
      {tipo === "pregunta" && (
        <text x="16" y="23" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff" fontFamily="Segoe UI, Arial">?</text>
      )}
      {tipo === "error" && <path d="M10.5 10.5 L21.5 21.5 M21.5 10.5 L10.5 21.5" stroke="#fff" strokeWidth="3" strokeLinecap="round" />}
    </svg>
  );
}

export function ProveedorMensajes({ children }: { children: ReactNode }) {
  const [cola, setCola] = useState<Peticion[]>([]);
  const sig = useRef(1);

  const abrir = useCallback((p: Omit<Peticion, "id" | "resolver">) =>
    new Promise<{ boton: number; valor?: string }>((resolver) => {
      setCola((c) => [...c, { ...p, id: sig.current++, resolver }]);
    }), []);

  const api: Api = {
    mensaje: useCallback(async (texto, o) => {
      await abrir({ tipo: o?.tipo ?? "info", titulo: o?.titulo ?? "Message", texto, botones: ["OK"] });
    }, [abrir]),
    confirmar: useCallback(async (texto, titulo = "Select an Option") => {
      const r = await abrir({ tipo: "pregunta", titulo, texto, botones: ["Yes", "No"] });
      return r.boton === 0;
    }, [abrir]),
    entrada: useCallback(async (texto, o) => {
      const r = await abrir({ tipo: "pregunta", titulo: o?.titulo ?? "Input", texto, botones: ["OK", "Cancel"],
        entrada: { valor: o?.valor ?? "", password: o?.password } });
      return r.boton === 0 ? r.valor ?? "" : null;
    }, [abrir]),
  };

  function cerrar(p: Peticion, boton: number, valor?: string) {
    setCola((c) => c.filter((x) => x.id !== p.id));
    p.resolver({ boton, valor });
  }

  return (
    <Ctx.Provider value={api}>
      {children}
      {cola.map((p) => (
        <DialogoMensaje key={p.id} p={p} cerrar={cerrar} />
      ))}
    </Ctx.Provider>
  );
}

function DialogoMensaje({ p, cerrar }: { p: Peticion; cerrar: (p: Peticion, b: number, v?: string) => void }) {
  const [valor, setValor] = useState(p.entrada?.valor ?? "");
  const cancelar = p.botones.length - 1;
  return (
    <Ventana titulo={p.titulo} ancho={p.entrada ? 360 : 280} iconoJava={false} onCerrar={() => cerrar(p, p.botones.length > 1 ? cancelar : 0)}>
      <form
        className="flex flex-col px-4 pt-4 pb-3"
        onSubmit={(e) => { e.preventDefault(); cerrar(p, 0, valor); }}
      >
        <div className="flex items-start gap-4">
          <div className="flex-none"><IconoTipo tipo={p.tipo} /></div>
          <div className="min-w-0 flex-1 pt-2 break-words whitespace-pre-line">
            {p.texto}
            {p.entrada && (
              <input
                data-foco
                className="sw-campo mt-2 w-full"
                type={p.entrada.password ? "password" : "text"}
                value={valor}
                onChange={(e) => setValor(e.target.value)}
              />
            )}
          </div>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          {p.botones.map((b, i) => (
            <button
              key={b}
              type={i === 0 ? "submit" : "button"}
              className={i === 0 ? "sw-boton primario min-w-[68px]" : "sw-boton min-w-[68px]"}
              onClick={i === 0 ? undefined : () => cerrar(p, i, valor)}
              data-foco={i === 0 && !p.entrada ? true : undefined}
            >
              {b}
            </button>
          ))}
        </div>
      </form>
    </Ventana>
  );
}
