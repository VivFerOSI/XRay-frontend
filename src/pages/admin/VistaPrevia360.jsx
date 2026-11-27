import { useEffect, useState } from 'react'
import { Eye, Loader2, Mail, TriangleAlert, X } from 'lucide-react'
import { adminApi } from '@/lib/adminApi'

/**
 * Qué recibe un evaluador: el formulario y el correo de invitación.
 *
 * El pedido fue poder saber qué se está mandando sin tener que pedirle a
 * alguien que reenvíe su invitación. No se guarda ni se envía nada: el
 * servidor arma todo con datos de ejemplo.
 *
 * El correo se muestra dentro de un `iframe` con `sandbox`: es HTML armado
 * para clientes de correo, con sus propios estilos y tablas, y meterlo en la
 * página rompería el panel.
 */
export default function VistaPrevia360({ assessmentKey, onCerrar }) {
  const [estado, setEstado] = useState('cargando')
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  const [pestana, setPestana] = useState('formulario')
  // El correo no es uno solo: dice cosas distintas según haya abierto la
  // ronda la persona evaluada o la empresa, así que se revisan los dos.
  const [quienConvoca, setQuienConvoca] = useState('empresa')

  useEffect(() => {
    adminApi
      .vistaPrevia360(assessmentKey)
      .then((x) => {
        setD(x)
        setEstado('ok')
      })
      .catch((e) => {
        setError(e.message)
        setEstado('error')
      })
  }, [assessmentKey])

  const convoca = (id, texto) => (
    <button
      type="button"
      onClick={() => setQuienConvoca(id)}
      className={`px-3 h-8 rounded-full font-body text-[11px] transition-colors ${
        quienConvoca === id
          ? 'border border-gold/50 bg-gold/10 text-gold'
          : 'border border-white/12 text-white/50 hover:text-white/80 hover:border-white/25'
      }`}
    >
      {texto}
    </button>
  )

  const tab = (id, icono, texto) => (
    <button
      type="button"
      onClick={() => setPestana(id)}
      className={`inline-flex items-center gap-1.5 px-4 h-9 rounded-full font-body text-xs transition-colors ${
        pestana === id
          ? 'bg-gold text-white'
          : 'border border-white/15 text-white/60 hover:text-gold hover:border-gold/40'
      }`}
    >
      {icono} {texto}
    </button>
  )

  return (
    <div className="rounded-xl border border-sky-400/25 bg-sky-400/5 p-5">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="font-body font-semibold text-white text-sm mb-0.5">
            Qué recibe quien evalúa
          </h3>
          <p className="font-body text-white/40 text-xs">
            Con datos de ejemplo. No se envía nada.
          </p>
        </div>
        <button
          type="button"
          onClick={onCerrar}
          className="text-white/35 hover:text-white transition-colors shrink-0"
          aria-label="Cerrar la vista previa"
        >
          <X size={16} />
        </button>
      </div>

      {estado === 'cargando' && (
        <p className="flex items-center gap-2 font-body text-white/60 text-sm">
          <Loader2 className="animate-spin" size={16} /> Cargando…
        </p>
      )}

      {estado === 'error' && (
        <p role="alert" className="font-body text-rose-400 text-sm">{error}</p>
      )}

      {estado === 'ok' && d && (
        <>
          {!d.listo && (
            <p className="rounded-lg border border-amber-400/30 bg-amber-400/5 px-4 py-3 font-body text-amber-300/90 text-xs leading-relaxed mb-4 flex items-start gap-2">
              <TriangleAlert size={14} className="shrink-0 mt-0.5" />
              <span>
                Así como está, el 360° todavía no se ofrece. {d.motivo}
              </span>
            </p>
          )}

          <div className="flex gap-2 mb-4 flex-wrap">
            {tab('formulario', <Eye size={14} />, 'El formulario')}
            {tab('correo', <Mail size={14} />, 'El correo de invitación')}
          </div>

          {pestana === 'formulario' ? (
            <div className="rounded-lg border border-white/10 bg-navy-deep/60 p-5 max-h-[32rem] overflow-y-auto">
              <p className="font-body text-white/45 text-xs mb-4">
                Escala de 1 ({d.escala[0]?.label}) a {d.escala.length} (
                {d.escala.at(-1)?.label}). Tienen {d.dias} días para responder.
              </p>
              {d.pilares.map((p) => (
                <div key={p.key} className="mb-5">
                  <p className="font-body font-semibold text-gold text-xs mb-2">{p.name}</p>
                  <div className="flex flex-col gap-2">
                    {p.questions.map((q) => (
                      <div key={q.id} className="flex gap-2.5 items-start">
                        <span className="font-body text-white/25 text-xs w-5 shrink-0 text-right pt-0.5">
                          {q.id}
                        </span>
                        {q.texto ? (
                          <p className="font-body text-white/70 text-xs leading-relaxed flex-1">
                            {q.texto}
                          </p>
                        ) : (
                          // Sin la versión en tercera persona no se puede
                          // mostrar nada: la original habla en primera.
                          <p className="font-body text-amber-400/80 text-xs leading-relaxed flex-1">
                            Falta la versión en tercera persona de:{' '}
                            <span className="text-white/35 italic">{q.original}</span>
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="flex gap-2 mb-3 flex-wrap">
                {convoca('empresa', 'La organiza la empresa')}
                {convoca('persona', 'La abre la persona evaluada')}
              </div>
              <iframe
                title="Correo de invitación"
                srcDoc={
                  quienConvoca === 'empresa'
                    ? (d.correoInvitacionEmpresa ?? d.correoInvitacion)
                    : d.correoInvitacion
                }
                sandbox=""
                className="w-full h-[32rem] rounded-lg border border-white/10 bg-white"
              />
              <p className="font-body text-white/35 text-[11px] leading-relaxed mt-3">
                {quienConvoca === 'empresa'
                  ? 'Es el que se manda cuando la ronda se arma desde el panel. No dice que la persona evaluada eligió a nadie, porque no lo hizo.'
                  : 'Es el que se manda cuando la ronda la abre la propia persona desde su informe.'}
              </p>
              <p className="font-body text-white/35 text-[11px] leading-relaxed mt-1">
                {d.destinatario
                  ? `Cuando se cierre la ronda, el informe comparativo va a ${d.destinatario}` +
                    (d.copiaAlEvaluado ? ' y también a la persona evaluada.' : '.')
                  : 'Cuando se cierre la ronda, el informe comparativo va a la persona evaluada.'}
              </p>
            </>
          )}
        </>
      )}
    </div>
  )
}
