import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, ChevronDown, Pencil, TriangleAlert } from 'lucide-react'
import { adminApi } from '@/lib/adminApi'

/**
 * Cómo está configurado el 360° en cada cuestionario.
 *
 * La pantalla de Evaluaciones 360° muestra lo que **pasa** (las rondas), pero
 * quien entra ahí buscando cambiar algo espera encontrar la configuración. No
 * se edita acá: la configuración es de cada cuestionario —sus afirmaciones en
 * tercera persona, sus grupos, su plazo— y tener dos formularios para el mismo
 * dato sería peor. Esto muestra el estado y lleva derecho al lugar donde se
 * edita, con la sección ya abierta.
 */
export default function Config360() {
  const [items, setItems] = useState(null)
  const [abierto, setAbierto] = useState(false)

  useEffect(() => {
    adminApi
      .configuracion360()
      .then(setItems)
      // Si falla, el bloque simplemente no aparece: es un atajo, no el
      // contenido de la pantalla.
      .catch(() => setItems([]))
  }, [])

  if (!items || items.length === 0) return null

  const conGrupos = items.filter((i) => i.grupos.length > 0).length
  const conProblema = items.filter((i) => i.habilitado && !i.listo).length

  return (
    <section className="rounded-xl border border-white/10 bg-white/3 mb-5 overflow-hidden">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        className="w-full flex items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-white/3 transition-colors"
      >
        <span className="font-body font-semibold text-white/85 text-sm">
          Cómo está configurado el 360° en cada cuestionario
        </span>
        <span className="flex items-center gap-2.5 shrink-0">
          {conProblema > 0 ? (
            <span className="font-body text-amber-400/90 text-xs">
              {conProblema} sin poder ofrecerse
            </span>
          ) : (
            <span className="font-body text-white/30 text-xs">
              {conGrupos > 0
                ? `${conGrupos} con grupos`
                : 'sin grupos definidos'}
            </span>
          )}
          <ChevronDown
            size={16}
            className={`text-white/35 transition-transform duration-200 ${
              abierto ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {abierto && (
        <div className="px-5 pb-5 pt-1 border-t border-white/8 flex flex-col gap-3">
          <p className="font-body text-white/40 text-[11px] leading-relaxed">
            El 360° se configura dentro de cada cuestionario, porque sus preguntas y sus grupos
            son propios. Desde acá vas directo a esa sección.
          </p>

          {items.map((i) => (
            <div
              key={i.key}
              className="rounded-lg border border-white/8 p-4 flex items-start justify-between gap-4 flex-wrap"
            >
              <div className="min-w-0">
                <p className="font-body font-semibold text-white text-sm mb-1">
                  {i.nombre}
                  {!i.activo && <span className="text-amber-400/80 font-normal"> · escondido</span>}
                </p>

                {!i.habilitado ? (
                  <p className="font-body text-white/35 text-xs">
                    360° desactivado. No se ofrece al terminar el cuestionario.
                  </p>
                ) : !i.listo ? (
                  <p className="font-body text-amber-400/90 text-xs flex items-start gap-1.5">
                    <TriangleAlert size={13} className="shrink-0 mt-0.5" />
                    {i.faltan === 1
                      ? 'Falta 1 afirmación en tercera persona: hasta completarla no se ofrece.'
                      : `Faltan ${i.faltan} afirmaciones en tercera persona: hasta completarlas no se ofrece.`}
                  </p>
                ) : (
                  <>
                    <p className="font-body text-emerald-400/90 text-xs flex items-center gap-1.5 mb-1.5">
                      <Check size={13} /> Listo: se ofrece al terminar el cuestionario.
                    </p>
                    <p className="font-body text-white/40 text-xs leading-relaxed">
                      {i.grupos.length > 0
                        ? `Grupos: ${i.grupos
                            .map((g) => `${g.label} (hasta ${g.max}, mínimo ${g.minimo})`)
                            .join(' · ')}`
                        : `Sin grupos: un promedio único, hasta ${i.maxEvaluadores} evaluadores.`}
                    </p>
                    <p className="font-body text-white/30 text-xs mt-1">
                      {i.dias} días para responder · el informe va a{' '}
                      {i.destinatario
                        ? `${i.destinatario}${i.copiaAlEvaluado ? ' y a la persona evaluada' : ''}`
                        : 'la persona evaluada'}
                      {i.rondas > 0 &&
                        ` · ${i.rondas} ${i.rondas === 1 ? 'ronda' : 'rondas'}`}
                    </p>
                  </>
                )}
              </div>

              {/*
                `?seccion=360` abre el editor con esa sección ya desplegada, así
                no hay que buscarla entre las demás.
              */}
              <Link
                to={`/admin/cuestionarios/${i.key}?seccion=360`}
                className="inline-flex items-center gap-1.5 font-body text-xs text-white/50 hover:text-gold transition-colors shrink-0"
              >
                <Pencil size={13} /> Configurar
              </Link>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
