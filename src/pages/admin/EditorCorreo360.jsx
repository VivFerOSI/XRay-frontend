import { Campo, Texto, campo } from './EditorCampos'

/**
 * Qué dice el correo que recibe quien va a evaluar a otra persona.
 *
 * Hay dos versiones porque cambia quién convoca. Si la ronda la abre la
 * propia persona evaluada desde su informe, haber sido elegido es cierto y
 * conviene decirlo: es lo que hace que alguien se tome diez minutos. Si la
 * organiza la empresa desde el panel, esa misma frase es falsa y encima
 * induce las dos reacciones que dejan un 360° sin información: callarse por
 * miedo a ser reconocido, o contestar lo que se supone que el jefe quiere
 * leer.
 *
 * Los dos textos son opcionales. Vacíos, se usa el que está de ejemplo en el
 * campo, que es exactamente lo que se manda.
 */

/**
 * Los textos por defecto, sólo para mostrarlos como ejemplo.
 *
 * Son una copia de los que arma el servidor en `evaluacion360.template.ts`.
 * Acá no deciden nada: si el campo queda vacío, el texto lo pone el servidor.
 * Si alguna vez se cambian allá, esto queda desactualizado como ayuda, pero
 * el correo sale bien igual.
 */
const EJEMPLOS = {
  porPersona: {
    asunto: '{evaluado} te invitó a aportar tu mirada',
    presentacion:
      '{evaluado} está haciendo un diagnóstico de su liderazgo y te eligió para aportar tu mirada.',
    anonimato:
      'Tus respuestas son anónimas: se promedian con las de las otras personas invitadas, así que nadie va a saber qué respondiste vos.',
  },
  porEmpresa: {
    asunto: 'Tu mirada para una evaluación',
    presentacion:
      'Se está haciendo un diagnóstico sobre la manera de trabajar de {evaluado}, y tu mirada es una de las que lo componen. La lista de quienes responden la armó quien coordina el proceso, no {evaluado}.',
    anonimato:
      'Tus respuestas son anónimas: el informe muestra el promedio del grupo y nunca una respuesta individual, así que {evaluado} no puede saber qué contestaste vos.',
  },
}

function Bloque({ caso, titulo, ayuda, def, editar }) {
  const textos = def.correoInvitacion360?.[caso] ?? {}
  const ejemplo = EJEMPLOS[caso]

  /** Escribe un campo sin pisar el otro caso. */
  const set = (clave) => (v) =>
    editar((d) => {
      d.correoInvitacion360 = d.correoInvitacion360 ?? {}
      d.correoInvitacion360[caso] = { ...(d.correoInvitacion360[caso] ?? {}), [clave]: v }
    })

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 flex flex-col gap-3">
      <div>
        <p className="font-body font-semibold text-white/85 text-sm">{titulo}</p>
        <p className="font-body text-white/40 text-[11px] leading-relaxed mt-0.5">{ayuda}</p>
      </div>

      <Campo etiqueta="Asunto">
        <input
          type="text"
          value={textos.asunto ?? ''}
          placeholder={ejemplo.asunto}
          onChange={(e) => set('asunto')(e.target.value)}
          className={campo}
        />
      </Campo>

      <Campo etiqueta="Primer párrafo: quién convoca y para qué">
        <Texto
          value={textos.presentacion}
          filas={3}
          placeholder={ejemplo.presentacion}
          onChange={set('presentacion')}
        />
      </Campo>

      <Campo etiqueta="Segundo párrafo: qué protege a quien responde">
        <Texto
          value={textos.anonimato}
          filas={3}
          placeholder={ejemplo.anonimato}
          onChange={set('anonimato')}
        />
      </Campo>
    </div>
  )
}

export default function EditorCorreo360({ def, editar }) {
  return (
    <div className="border-t border-white/8 pt-5">
      <p className="font-body text-[11px] uppercase tracking-wider text-white/40 mb-1">
        El correo que recibe quien evalúa
      </p>
      <p className="font-body text-white/45 text-xs leading-relaxed mb-4">
        Son dos textos porque cambia quién convoca, y eso cambia lo que teme quien lo recibe.
        Dejalos vacíos para usar los de ejemplo. Donde escribas{' '}
        <code className="text-gold/80">{'{evaluado}'}</code> va el nombre de la persona evaluada, y
        donde escribas <code className="text-gold/80">{'{cuestionario}'}</code>, el título del
        diagnóstico. Entre los dos párrafos el correo dice solo cuántas afirmaciones son y cuánto
        lleva responderlas.
      </p>

      <div className="grid lg:grid-cols-2 gap-4">
        <Bloque
          caso="porPersona"
          titulo="La abre la persona evaluada"
          ayuda="Desde su informe, al terminar el cuestionario. Acá sí eligió ella a quién invitar."
          def={def}
          editar={editar}
        />
        <Bloque
          caso="porEmpresa"
          titulo="La organiza la empresa"
          ayuda="Desde el panel, en Evaluaciones 360°. La lista la arma quien coordina, no la persona evaluada."
          def={def}
          editar={editar}
        />
      </div>
    </div>
  )
}
