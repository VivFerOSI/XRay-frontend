import { useState } from 'react'
import { Eye, Plus } from 'lucide-react'
import ControlesOrden from './ControlesOrden'
import { Campo, Texto, campo } from './EditorCampos'
import VistaPrevia360 from './VistaPrevia360'
import { SeccionInvitacion360 } from './EditorCierre'
import ListaTerceraPersona from './ListaTerceraPersona'
import EditorCorreo360 from './EditorCorreo360'

/**
 * La configuración de la evaluación 360° de un cuestionario.
 *
 * Los textos en tercera persona van junto a cada afirmación, en la sección de
 * pilares, porque se escriben mirando el original. Acá queda lo que vale para
 * el cuestionario entero: si está habilitada, cuánto dura, a quién llega el
 * informe y cómo se agrupan los evaluadores.
 */
export default function Editor360({ def, editar, faltanTerceras }) {
  const vinculos = def.vinculos360 ?? []
  const conGrupos = vinculos.length > 0
  const [verPrevia, setVerPrevia] = useState(false)

  return (
    <>
      <label className="flex items-start gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          checked={!!def.evaluacion360}
          onChange={(e) => editar((d) => { d.evaluacion360 = e.target.checked })}
          className="accent-gold w-4 h-4 mt-0.5"
        />
        <span>
          <span className="font-body text-white/75 text-sm">
            Ofrecer la evaluación 360° al terminar
          </span>
          <span className="block font-body text-white/35 text-[11px] mt-0.5">
            Quien complete el cuestionario va a poder invitar a su equipo a evaluarlo.
          </span>
        </span>
      </label>

      {def.evaluacion360 && faltanTerceras > 0 && (
        <p className="rounded-lg border border-amber-400/30 bg-amber-400/5 px-4 py-3 font-body text-amber-300/90 text-xs leading-relaxed">
          Faltan {faltanTerceras}{' '}
          {faltanTerceras === 1 ? 'afirmación' : 'afirmaciones'} en tercera persona. Hasta que
          estén todas, el 360° no se ofrece aunque esté habilitado: quien responde habla de otra
          persona, así que cada afirmación necesita su versión reescrita. Las podés completar
          acá abajo, o dentro de cada pilar junto al texto original.
        </p>
      )}

      {def.evaluacion360 && <ListaTerceraPersona def={def} editar={editar} />}

      {/*
        La vista previa lee del servidor, así que muestra lo último guardado:
        si hay cambios sin guardar, todavía no se ven acá.
      */}
      {verPrevia ? (
        <VistaPrevia360 assessmentKey={def.key} onCerrar={() => setVerPrevia(false)} />
      ) : (
        <button
          type="button"
          onClick={() => setVerPrevia(true)}
          className="self-start inline-flex items-center gap-1.5 rounded-full border border-sky-400/25 bg-sky-400/5 px-4 h-9 font-body text-xs text-sky-200/85 hover:bg-sky-400/10 hover:border-sky-400/45 transition-colors"
        >
          <Eye size={14} /> Ver qué recibe quien evalúa
        </button>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        <Campo
          etiqueta="Días para responder"
          ayuda="Pasado el plazo la ronda se cierra sola y se manda el informe con lo que haya."
        >
          <input
            type="number"
            min="1"
            max="60"
            value={def.dias360 ?? 7}
            onChange={(e) => editar((d) => { d.dias360 = Number(e.target.value) })}
            className={campo}
          />
        </Campo>
        <Campo
          etiqueta="Máximo de evaluadores"
          ayuda={
            conGrupos
              ? 'Con grupos definidos manda el tope de cada grupo, no este.'
              : 'Cuántas personas puede invitar.'
          }
        >
          <input
            type="number"
            min="1"
            max="20"
            value={def.maxEvaluadores ?? 3}
            onChange={(e) => editar((d) => { d.maxEvaluadores = Number(e.target.value) })}
            className={campo}
            disabled={conGrupos}
          />
        </Campo>
      </div>

      <Campo
        etiqueta="A dónde llega el informe comparativo"
        ayuda="Vacío significa que va a la persona evaluada, que es lo habitual. Completalo si quien organiza la evaluación quiere recibirlo."
      >
        <Texto
          value={def.destinatario360}
          filas={1}
          placeholder="Se envía a quien completó el cuestionario"
          onChange={(v) => editar((d) => { d.destinatario360 = v })}
        />
      </Campo>

      {def.destinatario360?.trim() && (
        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={!!def.copiaAlEvaluado360}
            onChange={(e) => editar((d) => { d.copiaAlEvaluado360 = e.target.checked })}
            className="accent-gold w-4 h-4 mt-0.5"
          />
          <span>
            <span className="font-body text-white/75 text-sm">
              Mandarle también una copia a la persona evaluada
            </span>
            <span className="block font-body text-white/35 text-[11px] mt-0.5">
              Sin esto, el informe llega sólo a la dirección de arriba.
            </span>
          </span>
        </label>
      )}

      <EditorCorreo360 def={def} editar={editar} />

      <div className="border-t border-white/8 pt-5">
        <p className="font-body text-[11px] uppercase tracking-wider text-white/40 mb-3">
          La invitación al final del informe
        </p>
        <div className="flex flex-col gap-4">
          <SeccionInvitacion360 def={def} editar={editar} />
        </div>
      </div>

      <div>
        <p className="font-body text-[11px] uppercase tracking-wider text-white/40 mb-2">
          Grupos de evaluadores
        </p>
        <p className="font-body text-white/40 text-[11px] leading-relaxed mb-3.5">
          Separar a quienes evalúan según su relación con la persona permite comparar la mirada
          de cada grupo por separado: por ejemplo, qué ve su jefatura y qué ve su equipo. Sin
          grupos, el informe muestra un promedio único de todos.
        </p>

        <div className="flex flex-col gap-4">
          {vinculos.map((v, i) => (
            <div key={v.key} className="rounded-lg border border-white/8 p-4">
              <div className="flex items-start justify-between gap-3 mb-3">
                <p className="font-body text-white/30 text-[11px]">
                  Se guarda como <code className="text-gold/70">{v.key}</code>
                </p>
                <ControlesOrden
                  indice={i}
                  total={vinculos.length}
                  etiqueta="grupo"
                  onSubir={() =>
                    editar((d) => {
                      const c = d.vinculos360
                      ;[c[i - 1], c[i]] = [c[i], c[i - 1]]
                    })
                  }
                  onBajar={() =>
                    editar((d) => {
                      const c = d.vinculos360
                      ;[c[i], c[i + 1]] = [c[i + 1], c[i]]
                    })
                  }
                  onEliminar={() => {
                    if (
                      !confirm(
                        `¿Quitar el grupo "${v.label}"?\n\nLas rondas en curso conservan lo ` +
                          'que se cargó, pero el informe va a dejar de mostrarlo aparte.',
                      )
                    )
                      return
                    editar((d) => { d.vinculos360.splice(i, 1) })
                  }}
                />
              </div>

              <div className="flex flex-col gap-3">
                <Campo etiqueta="Nombre del grupo">
                  <Texto
                    value={v.label}
                    filas={1}
                    placeholder="Su jefatura"
                    onChange={(x) => editar((d) => { d.vinculos360[i].label = x })}
                  />
                </Campo>
                <Campo etiqueta="Aclaración (opcional)">
                  <Texto
                    value={v.ayuda}
                    filas={1}
                    placeholder="Quien conduce su trabajo día a día"
                    onChange={(x) => editar((d) => { d.vinculos360[i].ayuda = x })}
                  />
                </Campo>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Campo etiqueta="Hasta cuántas personas">
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={v.max}
                      onChange={(e) =>
                        editar((d) => { d.vinculos360[i].max = Number(e.target.value) })
                      }
                      className={campo}
                    />
                  </Campo>
                  <Campo etiqueta="Respuestas para mostrarlo aparte">
                    <input
                      type="number"
                      min="2"
                      max="10"
                      value={v.minimo}
                      onChange={(e) =>
                        // Nunca menos de dos: con una sola respuesta, el
                        // promedio del grupo es esa respuesta.
                        editar((d) => {
                          d.vinculos360[i].minimo = Math.max(2, Number(e.target.value))
                        })
                      }
                      className={campo}
                    />
                  </Campo>
                </div>
                {v.minimo > v.max && (
                  <p className="font-body text-amber-400/90 text-[11px]">
                    Pedís {v.minimo} respuestas pero sólo se pueden invitar {v.max} personas:
                    así, este grupo nunca va a mostrarse por separado.
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            editar((d) => {
              d.vinculos360 = d.vinculos360 ?? []
              d.vinculos360.push({
                key: `vinculo${Date.now().toString(36)}`,
                label: 'Grupo nuevo',
                ayuda: '',
                max: 3,
                minimo: 2,
              })
            })
          }
          className="mt-3 inline-flex items-center gap-1.5 font-body text-xs text-white/45 hover:text-gold transition-colors"
        >
          <Plus size={14} /> Agregar grupo
        </button>

        <p className="font-body text-white/30 text-[11px] leading-relaxed mt-4">
          El mínimo protege el anonimato: con una sola respuesta, el promedio del grupo es esa
          respuesta y quien la dio queda expuesto. Un grupo que no llega a su mínimo no se
          muestra por separado, pero sus respuestas siguen contando en el promedio general.
        </p>
      </div>
    </>
  )
}
