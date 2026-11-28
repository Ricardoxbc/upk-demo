"use client";

import { useMemo, useState } from "react";
import { pagoAcumulado } from "@/lib/calculo";
import { monto, redondear, redondearArriba } from "@/lib/formato";
import { PAGO_VACIO, type Pago } from "@/lib/tipos";
import { NO_DISPONIBLE, useApp } from "../ContextoApp";
import Ventana from "../swing/Ventana";
import { aNumero, icono } from "../swing/util";

interface Props {
  total: number;
  totalDolar: number;
  tasa: number;
  onConfirmar: (p: Pago) => void;
  onCerrar: () => void;
  procesando: boolean;
}

type Campos = {
  dolar: string; zelle: string; refZelle: string; efectivo: string; biopago: string; infoZelle: string;
  usdt: string; cambio: string; punto: string; lote: string; referencia: string;
};

interface FilaTransferencia { id: number; bancoId: number; monto: string; referencia: string }

/** venta/DialogoPago — cobro de la factura (sin crédito, saldo ni pesos en la demo). */
export default function DialogoPago({ total, totalDolar, tasa, onConfirmar, onCerrar, procesando }: Props) {
  const { puntos, bancos } = useApp();
  const [c, setC] = useState<Campos>({
    dolar: "", zelle: "", refZelle: "", efectivo: "", biopago: "", infoZelle: "", usdt: "", cambio: "", punto: "", lote: "", referencia: "",
  });
  const [puntoId, setPuntoId] = useState<number | null>(puntos[0]?.id ?? null);
  const [excepcion, setExcepcion] = useState(false);
  const [transf, setTransf] = useState<FilaTransferencia[]>([]);
  const set = (k: keyof Campos) => (e: React.ChangeEvent<HTMLInputElement>) => setC({ ...c, [k]: e.target.value });

  const calculo = useMemo(() => {
    const nums = {
      dolar: aNumero(c.dolar), zelle: aNumero(c.zelle), efectivo: aNumero(c.efectivo), biopago: aNumero(c.biopago),
      usdt: aNumero(c.usdt), cambio: aNumero(c.cambio), punto: aNumero(c.punto),
    };
    const tr = transf.map((t) => aNumero(t.monto));
    if (Object.values(nums).some(Number.isNaN) || tr.some(Number.isNaN)) return null;
    const punto = puntos.find((p) => p.id === puntoId);
    const pago: Pago = {
      ...PAGO_VACIO,
      efectivo: nums.efectivo, biopago: nums.biopago, dolar: nums.dolar, zelle: nums.zelle,
      referencia_zelle: c.refZelle, info_zelle: c.infoZelle, usdt: nums.usdt, cambio_bs: nums.cambio,
      punto: punto ? nums.punto : 0, punto_id: punto && nums.punto ? punto.id : null, punto_nombre: punto && nums.punto ? punto.nombre : "",
      punto_lote: c.lote, punto_referencia: c.referencia,
      transferencias: transf.map((t, i) => ({
        bancoId: t.bancoId, banco: bancos.find((b) => b.id === t.bancoId)?.nombre ?? "", monto: tr[i], referencia: t.referencia,
      })),
      transferencia: redondear(tr.reduce((a, b) => a + b, 0)),
      excepcion,
    };
    const acumulado = pagoAcumulado(pago, tasa);
    return { pago, acumulado, nums, transferencia: pago.transferencia };
  }, [c, transf, puntoId, excepcion, tasa, puntos, bancos]);

  const extra = calculo ? calculo.acumulado - total : 0;
  const puedeConfirmar = !!calculo && !procesando && (calculo.acumulado >= redondearArriba(total) || excepcion);

  function bajarPunto() {
    if (!calculo) return;
    const sinPunto = calculo.acumulado - (calculo.pago.punto || 0);
    const resto = total - sinPunto <= 0 ? 0 : total - sinPunto;
    setC({ ...c, punto: redondearArriba(resto).toFixed(2) });
  }

  function confirmar() {
    if (puedeConfirmar && calculo) onConfirmar(calculo.pago);
  }

  const tecla = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") { e.preventDefault(); confirmar(); }
  };

  const abs = (x: number, y: number, w: number, h = 25) => ({ left: x, top: y, width: w, height: h });

  return (
    <Ventana ancho={420} alto={670} onCerrar={onCerrar} iconoJava={false}>
      <div className="relative h-full" onKeyDown={tecla}>
        <span className="absolute top-[3px] left-[60px] text-[28px] text-[#555]">Pago</span>
        <label className="sw-check absolute top-[22px] left-[201px]" title={NO_DISPONIBLE}><input type="checkbox" disabled />Credito</label>
        <label className="sw-check absolute top-[22px] left-[281px]">
          <input type="checkbox" checked={excepcion} onChange={(e) => setExcepcion(e.target.checked)} />Excepción de pago
        </label>
        <hr className="sw-separador absolute top-[51px] left-[8px] w-[400px]" />

        <span className="absolute top-[60px] left-[18px]">
          Dólar &nbsp;{calculo && calculo.nums.dolar ? `(${monto(calculo.nums.dolar * tasa)} Bs.)` : ""}
        </span>
        <input data-foco className="sw-campo absolute" style={abs(20, 82, 171)} value={c.dolar} onChange={set("dolar")} />
        <span className="absolute top-[60px] left-[218px]">Zelle &nbsp;/ &nbsp;ref</span>
        <input className="sw-campo absolute" style={abs(220, 82, 66)} value={c.zelle} onChange={set("zelle")} />
        <input className="sw-campo absolute" style={abs(310, 82, 86)} value={c.refZelle} onChange={set("refZelle")} />

        <span className="absolute top-[121px] left-[18px]">Bs.</span>
        <input className="sw-campo absolute" style={abs(20, 142, 76)} value={c.efectivo} onChange={set("efectivo")} />
        <span className="absolute top-[121px] left-[113px]">biopago</span>
        <input className="sw-campo absolute" style={abs(115, 142, 76)} value={c.biopago} onChange={set("biopago")} />
        <span className="absolute top-[121px] left-[218px]">Información Zelle</span>
        <input className="sw-campo absolute" style={abs(220, 142, 176)} value={c.infoZelle} onChange={set("infoZelle")} />

        <span className="absolute top-[180px] left-[18px]">
          Transferencias {calculo && calculo.transferencia ? <b className="ml-1">{monto(calculo.transferencia)} Bs.</b> : null}
        </span>
        <button
          type="button" title="Agregar transferencia" className="absolute top-[180px] left-[378px]"
          onClick={() => transf.length < 10 && setTransf([...transf, { id: Date.now(), bancoId: bancos[0]?.id ?? 0, monto: "", referencia: "" }])}
        >
          <img src={icono("_16/add.png")} alt="" />
        </button>
        <div className="sw-scroll absolute overflow-y-auto border border-[#c2c2c2] bg-[#f2f2f2] p-1" style={abs(20, 202, 376, 96)}>
          {transf.map((t) => (
            <div key={t.id} className="mb-1 flex items-center gap-1">
              <select className="sw-combo w-[120px]" value={t.bancoId} onChange={(e) => setTransf(transf.map((x) => (x.id === t.id ? { ...x, bancoId: Number(e.target.value) } : x)))}>
                {bancos.map((b) => <option key={b.id} value={b.id}>{b.nombre}</option>)}
              </select>
              <input className="sw-campo w-[95px]" placeholder="Monto Bs." value={t.monto} onChange={(e) => setTransf(transf.map((x) => (x.id === t.id ? { ...x, monto: e.target.value } : x)))} />
              <input className="sw-campo w-[110px]" placeholder="Referencia" value={t.referencia} onChange={(e) => setTransf(transf.map((x) => (x.id === t.id ? { ...x, referencia: e.target.value } : x)))} />
              <button type="button" title="Quitar" onClick={() => setTransf(transf.filter((x) => x.id !== t.id))}><img src={icono("_16/x.png")} alt="" /></button>
            </div>
          ))}
        </div>

        <label className="sw-check absolute top-[313px] left-[22px] text-[13px]" title={NO_DISPONIBLE}><input type="checkbox" disabled />Usar saldo disponible</label>
        <span className="absolute top-[316px] left-[248px]">Dólar usdt</span>
        <input className="sw-campo absolute" style={abs(320, 312, 76)} value={c.usdt} onChange={set("usdt")} />

        <span className="absolute top-[352px] left-[36px]">Saldo $</span>
        <input className="sw-campo absolute" style={abs(22, 373, 74, 23)} disabled title={NO_DISPONIBLE} />
        <span className="absolute top-[352px] left-[218px] text-[13px]">Pesos &nbsp;1.0</span>
        <input className="sw-campo absolute" style={abs(220, 373, 76)} disabled title={NO_DISPONIBLE} />
        <span className="absolute top-[352px] left-[318px] text-[13px]">Cambio Bs.</span>
        <input className="sw-campo absolute" style={abs(320, 373, 76)} value={c.cambio} onChange={set("cambio")} />

        <span className="absolute top-[412px] left-[18px] text-[13px]">
          Punto de venta {calculo && calculo.nums.punto ? `${monto(calculo.nums.punto)} Bs.` : ""}
        </span>
        <input className="sw-campo absolute" style={abs(20, 432, 346)} value={c.punto} onChange={set("punto")} />
        <button type="button" title="Completar el monto faltante por punto de venta" className="absolute top-[432px] left-[377px]" onClick={bajarPunto}>
          <img src={icono("_24/enlace.png")} alt="" />
        </button>
        <select className="sw-combo absolute" style={abs(20, 462, 376)} value={puntoId ?? ""} onChange={(e) => setPuntoId(Number(e.target.value))}>
          {puntos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </select>
        <input className="sw-campo absolute" style={abs(20, 491, 176)} title="Lote" value={c.lote} onChange={set("lote")} />
        <input className="sw-campo absolute" style={abs(220, 491, 176)} title="Referencia" value={c.referencia} onChange={set("referencia")} />

        <span className="absolute top-[532px] left-[18px] text-[13px]">Dinero acumulado &nbsp;/ &nbsp;faltante</span>
        <div
          className="sw-etiqueta-ro absolute !h-[26px] text-[13px]" style={abs(18, 551, 296, 26)}
          title={calculo ? `Llevo: ${monto(calculo.acumulado / tasa)} $. | ${extra < 0 ? "Faltan" : "Sobran"}: ${monto(extra / tasa)} $.` : undefined}
        >
          {calculo ? `${monto(calculo.acumulado)}Bs.  (${monto(extra)} | ${monto(extra / tasa)} $.)` : "Error"}
        </div>
        <div className="sw-etiqueta-ro absolute !h-[26px] text-[13px]" style={abs(18, 581, 296, 26)}>
          {monto(total)} &nbsp;({monto(totalDolar)} $) &nbsp;&lt;- Total
        </div>
        <button
          type="button"
          title="Confirmar pago"
          disabled={!puedeConfirmar}
          onClick={confirmar}
          className="absolute grid place-items-center rounded-[5px] border border-[#c2c2c2] bg-white hover:bg-[#f7f7f7] disabled:bg-[#f2f2f2]"
          style={abs(320, 553, 76, 54)}
        >
          <img src={icono("_48/check.png")} alt="" className={puedeConfirmar ? "" : "opacity-40 grayscale"} />
        </button>
      </div>
    </Ventana>
  );
}
