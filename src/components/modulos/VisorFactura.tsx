"use client";

import { useEffect, useRef, useState } from "react";
import { useUrlPdf } from "../swing/ApiContexto";
import Ventana from "../swing/Ventana";
import { icono } from "../swing/util";

/** Equivalente a JasperViewer: muestra el PDF de la factura. */
export default function VisorFactura({ ventaId, formato, onCerrar }: { ventaId: number; formato: "bs" | "dolar" | "a4"; onCerrar: () => void }) {
  const marco = useRef<HTMLIFrameElement>(null);
  const urlPdf = useUrlPdf();
  const [url, setUrl] = useState("");
  useEffect(() => {
    let vivo = true;
    urlPdf(ventaId, formato).then((u) => vivo && setUrl(u));
    return () => { vivo = false; };
  }, [urlPdf, ventaId, formato]);
  const boton = "grid h-[22px] w-[22px] place-items-center rounded-[3px] hover:bg-[#dcdcdc]";
  return (
    <Ventana titulo="JasperViewer" ancho={1000} alto={733} onCerrar={onCerrar} iconoJava={false}>
      <div className="flex h-full flex-col">
        <div className="flex h-[28px] flex-none items-center gap-1 border-b border-[#d6d6d6] px-2">
          <a className={boton} href={url} download={`factura-${ventaId}.pdf`} title="Guardar">
            <img src={icono("_16/save.png")} alt="Guardar" />
          </a>
          <button className={boton} title="Imprimir" onClick={() => marco.current?.contentWindow?.print()}>
            <img src={icono("_16/print.png")} alt="Imprimir" />
          </button>
          <button className={boton} title="Recargar" onClick={() => marco.current && (marco.current.src = url)}>
            <img src={icono("_16/refresh.png")} alt="Recargar" />
          </button>
        </div>
        {url && <iframe ref={marco} src={url} title="Factura" className="min-h-0 w-full flex-1 bg-[#808080]" />}
        <div className="flex h-[18px] flex-none items-center justify-center border-t border-[#d6d6d6] text-[11px] font-bold">Page 1 of 1</div>
      </div>
    </Ventana>
  );
}
