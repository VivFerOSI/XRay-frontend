import { Plus, Trash2 } from 'lucide-react'
import ControlesOrden from './ControlesOrden'
import { Campo, ListaTextos, Texto, campo } from './EditorCampos'

const NIVELES = [
  ['alto', 'Nivel alto'],
  ['medio', 'Nivel medio'],
  ['bajo', 'Nivel bajo'],
  ['muyBajo', 'Nivel muy bajo'],
]

/** Convierte una etiqueta en clave: "Qué cambió" → "queCambio". */
function claveDesde(texto, usadas) {
  const palabras = texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
    .slice(0, 4)
  const base =
    palabras.length > 0
      ? palabras[0] + palabras.slice(1).map((p) => p[0].toUpperCase() + p.slice(1)).join('')
      : `pregunta${Date.now().toString(36)}`
  // La clave queda guardada en cada respuesta: dos iguales mezclarían datos.
  let k = base
  for (let n = 2; usadas.includes(k); n++) k = `${base}${n}`
  return k
}

/**
 * Lista editable de preguntas de texto libre.
 *
 * La `key` se genera del enunciado y **no se edita**: es la que queda guardada
 * en cada respuesta, y cambiarla dejaría huérfano lo ya contestado.
 */
function Abiertas({ items = [], onCambio }) {
  return (
    <div className="flex flex-col gap-3">
      {items.map((q, i) => (
        <div key={q.key} className="rounded-lg border border-white/8 p-4">
          <div className="flex items-start justify-between gap-3 mb-3">
            <p className="font-body text-white/30 text-[11px]">
              Se guarda como <code className="text-gold/70">{q.key}</code>
            </p>
            <ControlesOrden
              indice={i}
              total={items.length}
              etiqueta="pregunta"
              onSubir={() => {
                const c = [...items]
                ;[c[i - 1], c[i]] = [c[i], c[i - 1]]
                onCambio(c)
              }}
              onBajar={() => {
                const c = [...items]
                ;[c[i], c[i + 1]] = [c[i + 1], c[i]]
                onCambio(c)
              }}
              onEliminar={() => {
                if (
                  !confirm(
                    `¿Quitar "${q.texto.slice(0, 60)}"?\n\nDeja de preguntarse. Lo que ya ` +
                      'respondieron queda guardado.',
                  )
                )
                  return
                onCambio(items.filter((_, j) => j !== i))
              }}
            />
          </div>
          <div className="flex flex-col gap-3">
            <Campo etiqueta="La pregunta">
              <Texto
                value={q.texto}
                filas={2}
                onChange={(v) =>
                  onCambio(items.map((x, j) => (j === i ? { ...x, texto: v } : x)))
                }
              />
            </Campo>
            <Campo etiqueta="Aclaración (opcional)">
              <Texto
                value={q.ayuda}
                filas={1}
                onChange={(v) =>
                  onCambio(items.map((x, j) => (j === i ? { ...x, ayuda: v } : x)))
                }
              />
            </Campo>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={!!q.obligatoria}
                onChange={(e) =>
                  onCambio(
                    items.map((x, j) =>
                      j === i ? { ...x, obligatoria: e.target.checked } : x,
                    ),
                  )
                }
                className="accent-gold w-4 h-4"
              />
              <span className="font-body text-white/60 text-xs">
                Hay que responderla para poder enviar
              </span>
            </label>
          </div>
        </div>
      ))}

      <button
        type="button"
        onClick={() =>
          onCambio([
            ...items,
            {
              key: claveDesde('Pregunta nueva', items.map((x) => x.key)),
              texto: '',
              ayuda: '',
            },
          ])
        }
        className="self-start inline-flex items-center gap-1.5 font-body text-xs text-white/45 hover:text-gold transition-colors"
      >
        <Plus size={14} /> Agregar pregunta
      </button>
    </div>
  )
}

/**
 * Preguntas de texto libre de la primera vuelta.
 *
 * No puntúan ni se comparan: se guardan tal cual y aparecen en la ficha de la
 * persona y en los Excel. Es lo que más le sirve a quien acompaña después.
 */
export function SeccionAbiertas({ def, editar }) {
  return (
    <>
      <p className="font-body text-white/40 text-[11px] leading-relaxed">
        Se preguntan al final, después de las afirmaciones. No suman puntaje ni se comparan con
        nada: quedan guardadas con la respuesta y salen en los Excel.
      </p>
      <Abiertas
        items={def.preguntasAbiertas ?? []}
        onCambio={(v) => editar((d) => { d.preguntasAbiertas = v })}
      />
    </>
  )
}

/**
 * El cierre del informe: la invitación a conversar.
 *
 * El texto se arma con el tono que da el nivel alcanzado más el tema que da
 * el pilar de foco. Sin agenda no se muestra nada: un cierre que invita a algo
 * sin decir a dónde ir es peor que no tenerlo.
 */
export function SeccionCierre({ def, editar }) {
  const c = def.cierre ?? {}
  const sinAgenda = !c.agendaUrl?.trim()

  const setCierre = (fn) =>
    editar((d) => {
      d.cierre = d.cierre ?? {}
      fn(d.cierre)
    })

  return (
    <>
      <Campo
        etiqueta="Enlace de la agenda"
        ayuda="Calendly, la agenda de Google o la que usen. Sin esto el informe no muestra el cierre y el contacto sigue siendo por WhatsApp."
      >
        <Texto
          value={c.agendaUrl}
          filas={1}
          placeholder="https://calendly.com/…"
          onChange={(v) => setCierre((x) => { x.agendaUrl = v })}
        />
      </Campo>

      {sinAgenda && (
        <p className="rounded-lg border border-amber-400/30 bg-amber-400/5 px-4 py-3 font-body text-amber-300/90 text-xs leading-relaxed">
          Sin enlace de agenda, lo que escribas acá abajo no se muestra.
        </p>
      )}

      <Campo etiqueta="Texto del botón">
        <Texto
          value={c.textoBoton}
          filas={1}
          placeholder="Agendar una conversación"
          onChange={(v) => setCierre((x) => { x.textoBoton = v })}
        />
      </Campo>

      <div>
        <p className="font-body text-[11px] uppercase tracking-wider text-white/40 mb-2">
          El tono, según el resultado
        </p>
        <p className="font-body text-white/40 text-[11px] leading-relaxed mb-3">
          La primera frase del cierre. Cambia según el nivel que haya alcanzado la persona.
        </p>
        <div className="flex flex-col gap-3">
          {NIVELES.map(([level, etiqueta]) => {
            const i = (c.porNivel ?? []).findIndex((x) => x.level === level)
            return (
              <Campo key={level} etiqueta={etiqueta}>
                <Texto
                  value={i === -1 ? '' : c.porNivel[i].texto}
                  filas={2}
                  onChange={(v) =>
                    setCierre((x) => {
                      x.porNivel = x.porNivel ?? []
                      const j = x.porNivel.findIndex((y) => y.level === level)
                      if (j === -1) x.porNivel.push({ level, texto: v })
                      else x.porNivel[j].texto = v
                    })
                  }
                />
              </Campo>
            )
          })}
        </div>
      </div>

      <div>
        <p className="font-body text-[11px] uppercase tracking-wider text-white/40 mb-2">
          El tema, según el pilar de foco
        </p>
        <p className="font-body text-white/40 text-[11px] leading-relaxed mb-3">
          La segunda frase. Cambia según cuál haya sido el pilar más bajo, que es lo que hace
          que la invitación se sienta dirigida a esa persona.
        </p>
        <div className="flex flex-col gap-3">
          {def.pilares.map((p) => {
            const i = (c.porFoco ?? []).findIndex((x) => x.pilarKey === p.key)
            return (
              <Campo key={p.key} etiqueta={p.name}>
                <Texto
                  value={i === -1 ? '' : c.porFoco[i].texto}
                  filas={2}
                  onChange={(v) =>
                    setCierre((x) => {
                      x.porFoco = x.porFoco ?? []
                      const j = x.porFoco.findIndex((y) => y.pilarKey === p.key)
                      if (j === -1) x.porFoco.push({ pilarKey: p.key, texto: v })
                      else x.porFoco[j].texto = v
                    })
                  }
                />
              </Campo>
            )
          })}
        </div>
      </div>

      <Campo
        etiqueta="El paso concreto"
        ayuda="Lo que se propone hacer, de bajo compromiso. Va justo antes del botón."
      >
        <Texto
          value={c.pasoConcreto}
          filas={3}
          onChange={(v) => setCierre((x) => { x.pasoConcreto = v })}
        />
      </Campo>

      <div>
        <p className="font-body text-[11px] uppercase tracking-wider text-white/40 mb-2">
          Segundo enlace
        </p>
        <p className="font-body text-white/40 text-[11px] leading-relaxed mb-3">
          Para llevar la conversación a la organización. Aparece al lado del botón, más discreto.
        </p>
        <div className="grid sm:grid-cols-2 gap-3">
          <Campo etiqueta="Texto">
            <Texto
              value={c.enlaceSecundario?.texto}
              filas={1}
              placeholder="Llevarlo a mi organización"
              onChange={(v) =>
                setCierre((x) => {
                  x.enlaceSecundario = { ...(x.enlaceSecundario ?? {}), texto: v }
                })
              }
            />
          </Campo>
          <Campo etiqueta="Enlace">
            <Texto
              value={c.enlaceSecundario?.url}
              filas={1}
              placeholder="https://…"
              onChange={(v) =>
                setCierre((x) => {
                  x.enlaceSecundario = { ...(x.enlaceSecundario ?? {}), url: v }
                })
              }
            />
          </Campo>
        </div>
      </div>
    </>
  )
}

/**
 * La prioridad entre pilares para desempatar el pilar de foco.
 *
 * Cuando dos pilares empatan en el puntaje más bajo hay que elegir uno, y que
 * decida el orden en que están escritos sería arbitrario. Acá se define cuál
 * gana: conviene poner primero el que mejor continúa en el acompañamiento.
 */
export function SeccionFoco({ def, editar }) {
  const orden = def.prioridadFoco ?? []
  // Los que todavía no se ordenaron van al final, como hace el cálculo real.
  const ordenados = [
    ...orden.filter((k) => def.pilares.some((p) => p.key === k)),
    ...def.pilares.map((p) => p.key).filter((k) => !orden.includes(k)),
  ]

  const mover = (i, delta) => {
    const c = [...ordenados]
    ;[c[i], c[i + delta]] = [c[i + delta], c[i]]
    editar((d) => { d.prioridadFoco = c })
  }

  return (
    <>
      <div className="grid sm:grid-cols-2 gap-4">
        <Campo
          etiqueta="Cómo se llama ese pilar"
          ayuda="Por defecto, “Pilar de foco”."
        >
          <Texto
            value={def.etiquetaFoco}
            filas={1}
            placeholder="Pilar de foco"
            onChange={(v) => editar((d) => { d.etiquetaFoco = v })}
          />
        </Campo>
        <Campo
          etiqueta="Cuando le fue bien en todo"
          ayuda="Ahí no corresponde hablar de carencia. Por defecto, “Pilar a afinar”."
        >
          <Texto
            value={def.etiquetaFocoAlto}
            filas={1}
            placeholder="Pilar a afinar"
            onChange={(v) => editar((d) => { d.etiquetaFocoAlto = v })}
          />
        </Campo>
      </div>

      <div>
        <p className="font-body text-[11px] uppercase tracking-wider text-white/40 mb-2">
          Prioridad en caso de empate
        </p>
        <p className="font-body text-white/40 text-[11px] leading-relaxed mb-3">
          Si dos pilares quedan con el mismo puntaje más bajo, se señala el que esté más arriba
          en esta lista.
        </p>
        <div className="flex flex-col gap-2">
          {ordenados.map((k, i) => {
            const p = def.pilares.find((x) => x.key === k)
            if (!p) return null
            return (
              <div
                key={k}
                className="flex items-center justify-between gap-3 rounded-lg border border-white/8 px-4 py-2.5"
              >
                <span className="font-body text-white/75 text-sm min-w-0 truncate">
                  <span className="text-gold/70 mr-2">{i + 1}.</span>
                  {p.name}
                </span>
                <ControlesOrden
                  indice={i}
                  total={ordenados.length}
                  etiqueta="pilar"
                  onSubir={() => mover(i, -1)}
                  onBajar={() => mover(i, 1)}
                  onEliminar={null}
                />
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}

/**
 * La segunda vuelta, posterior al acompañamiento.
 *
 * Quien ya trabajó sobre su resultado suele volverse más exigente consigo
 * mismo, así que su puntaje puede no subir aunque haya mejorado. Las preguntas
 * retrospectivas preguntan el cambio directamente y son la protección contra
 * ese sesgo.
 */
export function SeccionSeguimiento({ def, editar }) {
  const sg = def.seguimiento ?? {}
  const setSg = (fn) =>
    editar((d) => {
      d.seguimiento = d.seguimiento ?? {}
      fn(d.seguimiento)
    })

  return (
    <>
      <label className="flex items-start gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          checked={!!sg.activo}
          onChange={(e) => setSg((x) => { x.activo = e.target.checked })}
          className="accent-gold w-4 h-4 mt-0.5"
        />
        <span>
          <span className="font-body text-white/75 text-sm">
            Habilitar la segunda medición
          </span>
          <span className="block font-body text-white/35 text-[11px] mt-0.5">
            Se accede con un enlace aparte, que mandás vos cuando corresponda.
          </span>
        </span>
      </label>

      {sg.activo && (
        <p className="rounded-lg border border-sky-400/25 bg-sky-400/5 px-4 py-3 font-body text-sky-200/85 text-xs leading-relaxed">
          El enlace para la segunda vuelta es el del cuestionario con{' '}
          <code className="text-white/90">?seguimiento=1</code> al final:
          <br />
          <span className="text-white/60 break-all">
            {typeof window !== 'undefined' ? window.location.origin : ''}
            /autoevaluacion/{def.key}?seguimiento=1
          </span>
        </p>
      )}

      <Campo
        etiqueta="Texto que explica que es una segunda medición"
        ayuda="Se lee antes de las preguntas sobre el cambio."
      >
        <Texto
          value={sg.intro}
          filas={3}
          onChange={(v) => setSg((x) => { x.intro = v })}
        />
      </Campo>

      <Campo
        etiqueta="La pregunta sobre cada pilar"
        ayuda="Se repite para cada pilar. Escribí {pilar} donde quieras que aparezca su nombre."
      >
        <Texto
          value={sg.preguntaPorPilar}
          filas={2}
          placeholder="Comparado con hace 3 meses, en {pilar} el equipo está…"
          onChange={(v) => setSg((x) => { x.preguntaPorPilar = v })}
        />
      </Campo>

      <div>
        <p className="font-body text-[11px] uppercase tracking-wider text-white/40 mb-2">
          Las opciones de respuesta
        </p>
        <p className="font-body text-white/40 text-[11px] leading-relaxed mb-3">
          De peor a mejor, en ese orden.
        </p>
        <div className="flex flex-col gap-2">
          {(sg.escala ?? []).map((e, i) => (
            <div key={i} className="flex gap-2 items-center">
              <span className="font-body text-white/25 text-xs w-5 shrink-0 text-right">
                {e.value}
              </span>
              <input
                value={e.label}
                onChange={(ev) =>
                  setSg((x) => { x.escala[i].label = ev.target.value })
                }
                className={campo}
                placeholder="Mucho mejor"
              />
              <button
                type="button"
                onClick={() =>
                  setSg((x) => {
                    x.escala.splice(i, 1)
                    // Los valores quedan de corrido: son el número que se guarda.
                    x.escala.forEach((o, j) => { o.value = j + 1 })
                  })
                }
                className="p-2 rounded text-white/35 hover:text-rose-400 hover:bg-white/8 transition-colors shrink-0"
                aria-label="Eliminar opción"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() =>
            setSg((x) => {
              x.escala = x.escala ?? []
              x.escala.push({ value: x.escala.length + 1, label: '' })
            })
          }
          className="mt-2.5 inline-flex items-center gap-1.5 font-body text-xs text-white/45 hover:text-gold transition-colors"
        >
          <Plus size={14} /> Agregar opción
        </button>

        {(sg.escala ?? []).length === 0 && (
          <button
            type="button"
            onClick={() =>
              setSg((x) => {
                x.escala = [
                  'Mucho peor',
                  'Peor',
                  'Igual',
                  'Mejor',
                  'Mucho mejor',
                ].map((label, i) => ({ value: i + 1, label }))
              })
            }
            className="mt-2.5 ml-4 inline-flex items-center gap-1.5 font-body text-xs text-gold/80 hover:text-gold transition-colors"
          >
            <Plus size={14} /> Usar la escala habitual (mucho peor → mucho mejor)
          </button>
        )}
      </div>

      <div>
        <p className="font-body text-[11px] uppercase tracking-wider text-white/40 mb-2">
          Preguntas abiertas de la segunda vuelta
        </p>
        <p className="font-body text-white/40 text-[11px] leading-relaxed mb-3">
          Reemplazan a las de la primera. Suelen ser “¿Qué cambió?” y “¿Qué falta todavía?”.
        </p>
        <Abiertas
          items={sg.preguntasAbiertas ?? []}
          onCambio={(v) => setSg((x) => { x.preguntasAbiertas = v })}
        />
      </div>
    </>
  )
}

/** Los textos de la invitación al 360°, al pie del informe. */
export function SeccionInvitacion360({ def, editar }) {
  const inv = def.invitacion360 ?? {}
  const setInv = (fn) =>
    editar((d) => {
      d.invitacion360 = d.invitacion360 ?? {}
      fn(d.invitacion360)
    })

  return (
    <>
      <p className="font-body text-white/40 text-[11px] leading-relaxed">
        Lo que se lee al final del informe, invitando a sumar la mirada de otros. Conviene que
        diga a quién invitar: no es lo mismo pedírselo a quien te conduce que a quien evaluaste.
      </p>
      <Campo etiqueta="Título">
        <Texto
          value={inv.titulo}
          filas={1}
          placeholder="Sumá la mirada de tu equipo"
          onChange={(v) => setInv((x) => { x.titulo = v })}
        />
      </Campo>
      <Campo etiqueta="Texto">
        <Texto
          value={inv.texto}
          filas={4}
          placeholder="Esta es tu mirada. ¿Querés saber cómo te ven? Invitá a tu jefe, a un par y a un colaborador."
          onChange={(v) => setInv((x) => { x.texto = v })}
        />
      </Campo>
    </>
  )
}

export { ListaTextos }
