import { useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { Texto } from './EditorCampos'

/**
 * Las afirmaciones en tercera persona, todas en una lista.
 *
 * En los pilares cada una se edita debajo de su original, que es como
 * conviene escribirlas. Pero para revisarlas de corrido —o completar las que
 * faltan sin abrir pilar por pilar— hace falta verlas juntas, y eso es esto.
 *
 * Escribe sobre el mismo `def` que el resto del editor, así que lo que se
 * cambie acá aparece también en los pilares y se guarda con el botón de
 * siempre.
 */
export default function ListaTerceraPersona({ def, editar }) {
  const [abierta, setAbierta] = useState(false)
  const [soloFaltantes, setSoloFaltantes] = useState(false)

  // Se aplana conservando en qué pilar y en qué posición vive cada una: son
  // las coordenadas con las que después se escribe el cambio.
  const todas = def.pilares.flatMap((p, iPilar) =>
    p.questions.map((q, iQ) => ({ q, iPilar, iQ, pilar: p.name })),
  )
  const faltan = todas.filter((x) => !x.q.textoTercera?.trim()).length
  const visibles = soloFaltantes
    ? todas.filter((x) => !x.q.textoTercera?.trim())
    : todas

  // Para encabezar cada grupo sin repetir el nombre del pilar en cada fila.
  let pilarAnterior = null

  return (
    <div className="rounded-lg border border-white/8 overflow-hidden">
      <button
        type="button"
        onClick={() => setAbierta((v) => !v)}
        aria-expanded={abierta}
        className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-white/3 transition-colors"
      >
        <span className="font-body font-semibold text-white/85 text-sm">
          Las {todas.length} afirmaciones en tercera persona
        </span>
        <span className="flex items-center gap-2 shrink-0">
          {faltan === 0 ? (
            <span className="flex items-center gap-1.5 font-body text-emerald-400 text-xs">
              <Check size={14} /> completas
            </span>
          ) : (
            <span className="font-body text-amber-400/90 text-xs">
              faltan {faltan}
            </span>
          )}
          <ChevronDown
            size={16}
            className={`text-white/35 transition-transform duration-200 ${
              abierta ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {abierta && (
        <div className="px-4 pb-4 pt-1 border-t border-white/8">
          <p className="font-body text-white/40 text-[11px] leading-relaxed mb-3">
            Arriba, en gris, la afirmación original. Abajo, la misma hablando de la persona
            evaluada: en general alcanza con pasar el verbo a tercera persona y cambiar "mi"
            por "su". Lo que cambies acá se ve también dentro de cada pilar.
          </p>

          {faltan > 0 && (
            <label className="flex items-center gap-2.5 cursor-pointer mb-4">
              <input
                type="checkbox"
                checked={soloFaltantes}
                onChange={(e) => setSoloFaltantes(e.target.checked)}
                className="accent-gold w-4 h-4"
              />
              <span className="font-body text-white/60 text-xs">
                Mostrar sólo las {faltan} que faltan
              </span>
            </label>
          )}

          <div className="flex flex-col gap-4">
            {visibles.map(({ q, iPilar, iQ, pilar }) => {
              const encabezar = pilar !== pilarAnterior
              pilarAnterior = pilar
              return (
                <div key={`${iPilar}-${iQ}`}>
                  {encabezar && (
                    <p className="font-body font-semibold text-gold text-xs mb-2.5 mt-1">
                      {pilar}
                    </p>
                  )}
                  <div className="flex gap-2.5 items-start">
                    <span className="font-body text-white/25 text-xs w-5 shrink-0 text-right pt-1">
                      {q.id}
                    </span>
                    <div className="flex-1 flex flex-col gap-1.5">
                      <p className="font-body text-white/35 text-xs leading-relaxed">
                        {q.text}
                      </p>
                      <Texto
                        value={q.textoTercera}
                        placeholder="La misma afirmación, hablando de la persona evaluada"
                        onChange={(v) =>
                          editar((d) => {
                            d.pilares[iPilar].questions[iQ].textoTercera = v
                          })
                        }
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {visibles.length === 0 && (
            <p className="font-body text-emerald-400/80 text-xs py-3">
              No falta ninguna.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
