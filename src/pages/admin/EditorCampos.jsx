import { Plus, Trash2 } from 'lucide-react'
import ControlesOrden from './ControlesOrden'

/**
 * Piezas compartidas del editor de cuestionarios.
 *
 * El editor maneja un único objeto `def` y una función `editar(fn)` que aplica
 * el cambio sobre una copia profunda. Todo lo de acá recibe esos dos y escribe
 * directamente en la rama que le toca: así no hay estado duplicado ni hay que
 * sincronizar nada al guardar.
 */

export const campo =
  'w-full bg-white/4 border border-white/10 rounded-lg px-3 py-2.5 text-white font-body text-sm ' +
  'focus:outline-none focus:border-gold transition-colors duration-150 resize-y'

export const numero =
  'w-16 bg-white/4 border border-white/10 rounded px-2 py-1 text-white font-body text-xs ' +
  'focus:outline-none focus:border-gold text-center'

/** Textarea que crece con el contenido, para no editar textos largos en una ranura. */
export function Texto({ value, onChange, filas = 2, ...props }) {
  return (
    <textarea
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      rows={filas}
      className={campo}
      {...props}
    />
  )
}

/** Campo con su rótulo encima, que es como se ve todo el editor. */
export function Campo({ etiqueta, ayuda, children }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-body text-[11px] uppercase tracking-wider text-white/40">
        {etiqueta}
      </span>
      {children}
      {ayuda && <span className="font-body text-white/30 text-[11px]">{ayuda}</span>}
    </label>
  )
}

/** Sección plegable, con el mismo comportamiento que las de pilares. */
export function Seccion({ id, marca, titulo, resumen, abierto, setAbierto, children }) {
  const expandido = abierto === id
  return (
    <section
      data-guia={marca}
      className="rounded-xl border border-white/10 bg-white/3 mb-3 overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setAbierto(expandido ? null : id)}
        className="w-full flex items-center justify-between gap-3 p-5 text-left hover:bg-white/3"
      >
        <span className="font-body font-semibold text-white text-sm">{titulo}</span>
        <span className="font-body text-white/35 text-xs shrink-0">
          {resumen} · {expandido ? 'ocultar' : 'editar'}
        </span>
      </button>
      {expandido && (
        <div className="px-5 pb-5 flex flex-col gap-4 border-t border-white/8 pt-5">
          {children}
        </div>
      )}
    </section>
  )
}

/**
 * Lista de párrafos sueltos (la lectura general, lo que explora el test).
 *
 * `onCambio` recibe el array nuevo entero: el llamador decide en qué rama de
 * `def` lo deja.
 */
export function ListaTextos({ etiqueta, ayuda, items = [], onCambio, placeholder, filas = 2 }) {
  return (
    <div>
      <p className="font-body text-[11px] uppercase tracking-wider text-white/40 mb-2">
        {etiqueta}
      </p>
      {ayuda && <p className="font-body text-white/30 text-[11px] mb-2.5">{ayuda}</p>}
      <div className="flex flex-col gap-2.5">
        {items.map((t, i) => (
          <div key={i} className="flex gap-2 items-start">
            <span className="text-gold text-sm pt-2.5 shrink-0">•</span>
            <Texto
              value={t}
              filas={filas}
              placeholder={placeholder}
              onChange={(v) => {
                const copia = [...items]
                copia[i] = v
                onCambio(copia)
              }}
            />
            <div className="pt-1.5">
              <ControlesOrden
                indice={i}
                total={items.length}
                etiqueta="texto"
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
                onEliminar={() => onCambio(items.filter((_, j) => j !== i))}
              />
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onCambio([...items, ''])}
        className="mt-3 inline-flex items-center gap-1.5 font-body text-xs text-white/45 hover:text-gold transition-colors"
      >
        <Plus size={14} /> Agregar
      </button>
    </div>
  )
}

/**
 * Las opciones de un campo desplegable.
 *
 * Es lo que convierte un campo de texto libre en uno de lista cerrada: sin
 * opciones se escribe a mano, con opciones se elige. Para segmentar después
 * conviene la lista, porque el texto libre llega escrito de mil formas.
 */
function OpcionesCampo({ opciones, onCambio }) {
  if (!opciones) {
    return (
      <button
        type="button"
        onClick={() => onCambio(['Primera opción', 'Segunda opción'])}
        className="self-start inline-flex items-center gap-1.5 font-body text-xs text-white/45 hover:text-gold transition-colors"
      >
        <Plus size={14} /> Convertir en lista de opciones
      </button>
    )
  }

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 mb-2">
        <p className="font-body text-[11px] uppercase tracking-wider text-white/40">
          Opciones del desplegable
        </p>
        <button
          type="button"
          onClick={() => onCambio(undefined)}
          className="font-body text-[11px] text-white/35 hover:text-rose-400 transition-colors"
        >
          Volver a texto libre
        </button>
      </div>
      <div className="flex flex-col gap-2">
        {opciones.map((o, i) => (
          <div key={i} className="flex gap-2 items-center">
            <input
              value={o}
              onChange={(e) => {
                const c = [...opciones]
                c[i] = e.target.value
                onCambio(c)
              }}
              className={campo}
              placeholder="Texto de la opción"
            />
            <button
              type="button"
              onClick={() => onCambio(opciones.filter((_, j) => j !== i))}
              disabled={opciones.length <= 1}
              className="p-2 rounded text-white/35 hover:text-rose-400 hover:bg-white/8 disabled:opacity-20 transition-colors shrink-0"
              aria-label="Eliminar opción"
              title="Eliminar opción"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onCambio([...opciones, ''])}
        className="mt-2.5 inline-flex items-center gap-1.5 font-body text-xs text-white/45 hover:text-gold transition-colors"
      >
        <Plus size={14} /> Agregar opción
      </button>
    </div>
  )
}

/** Las cuatro claves que tienen columna propia en la base de datos. */
const CLAVES_FIJAS = ['nombreEmprendimiento', 'sector', 'antiguedad', 'tamanoEquipo']

/** Convierte una etiqueta en clave: "Rango etario" → "rangoEtario". */
function claveDesde(label) {
  const palabras = label
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean)
  if (palabras.length === 0) return `campo${Date.now().toString(36)}`
  return (
    palabras[0] +
    palabras.slice(1).map((p) => p[0].toUpperCase() + p.slice(1)).join('')
  )
}

/**
 * Los datos que se piden antes de las afirmaciones.
 *
 * Son los que después permiten segmentar los resultados, así que es donde se
 * agrega, por ejemplo, un rango etario. La clave de cada campo se genera sola
 * a partir de la etiqueta y **no se edita**: es la que queda guardada en cada
 * respuesta, y cambiarla dejaría huérfanos los datos ya recogidos.
 */
export function SeccionDatosPrevios({ def, editar }) {
  const campos = def.orgFields ?? []

  return (
    <>
      <Campo etiqueta="Título del paso">
        <Texto
          value={def.orgFieldsTitle}
          filas={1}
          placeholder="Sobre tu organización"
          onChange={(v) => editar((d) => { d.orgFieldsTitle = v })}
        />
      </Campo>

      <div className="flex flex-col gap-4">
        {campos.map((f, i) => (
          <div key={f.key} className="rounded-lg border border-white/8 p-4">
            <div className="flex items-start justify-between gap-3 mb-3">
              <p className="font-body text-white/30 text-[11px]">
                Se guarda como <code className="text-gold/70">{f.key}</code>
                {CLAVES_FIJAS.includes(f.key) && ' · campo original'}
              </p>
              <ControlesOrden
                indice={i}
                total={campos.length}
                etiqueta="campo"
                onSubir={() =>
                  editar((d) => {
                    const c = d.orgFields
                    ;[c[i - 1], c[i]] = [c[i], c[i - 1]]
                  })
                }
                onBajar={() =>
                  editar((d) => {
                    const c = d.orgFields
                    ;[c[i], c[i + 1]] = [c[i + 1], c[i]]
                  })
                }
                onEliminar={() => {
                  if (
                    !confirm(
                      `¿Quitar "${f.label}"?\n\nDeja de preguntarse en el cuestionario. ` +
                        'Lo que ya respondieron queda guardado.',
                    )
                  )
                    return
                  editar((d) => { d.orgFields.splice(i, 1) })
                }}
              />
            </div>

            <div className="flex flex-col gap-3">
              <Campo etiqueta="Etiqueta">
                <Texto
                  value={f.label}
                  filas={1}
                  onChange={(v) => editar((d) => { d.orgFields[i].label = v })}
                />
              </Campo>
              <Campo etiqueta="Texto de ayuda dentro del campo">
                <Texto
                  value={f.placeholder}
                  filas={1}
                  placeholder="Ej.: Elegí una opción"
                  onChange={(v) => editar((d) => { d.orgFields[i].placeholder = v })}
                />
              </Campo>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!f.optional}
                  onChange={(e) =>
                    editar((d) => { d.orgFields[i].optional = e.target.checked })
                  }
                  className="accent-gold w-4 h-4"
                />
                <span className="font-body text-white/60 text-xs">
                  Se puede dejar vacío
                </span>
              </label>

              <OpcionesCampo
                opciones={f.options}
                onCambio={(ops) =>
                  editar((d) => {
                    if (ops) d.orgFields[i].options = ops
                    else delete d.orgFields[i].options
                  })
                }
              />
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() =>
          editar((d) => {
            const label = 'Campo nuevo'
            d.orgFields = d.orgFields ?? []
            d.orgFields.push({
              key: claveDesde(`${label} ${d.orgFields.length + 1}`),
              label,
              placeholder: '',
            })
          })
        }
        className="self-start inline-flex items-center gap-1.5 font-body text-xs text-white/45 hover:text-gold transition-colors"
      >
        <Plus size={14} /> Agregar campo
      </button>

      <p className="font-body text-white/30 text-[11px] leading-relaxed">
        Un ejemplo: para separar por edad, agregá un campo con etiqueta "Rango
        etario", convertilo en lista y poné las opciones "Hasta 40" y "Más de 40".
        A partir de ahí aparece como columna propia en el Excel de resultados.
      </p>
    </>
  )
}

/**
 * La pregunta del "norte" y sus opciones.
 *
 * Es la única pregunta que no puntúa: define el cierre de la devolución. Las
 * claves de las opciones quedan guardadas en cada respuesta, así que tampoco se
 * editan a mano.
 */
export function SeccionNorte({ def, editar }) {
  const opciones = def.norteOptions ?? []
  const usaCruces = (def.cruces?.length ?? 0) > 0

  return (
    <>
      <Campo etiqueta="La pregunta">
        <Texto
          value={def.norteQuestion}
          filas={2}
          placeholder="¿Cuál es tu foco principal hoy?"
          onChange={(v) => editar((d) => { d.norteQuestion = v })}
        />
      </Campo>

      <div className="flex flex-col gap-4">
        {opciones.map((o, i) => (
          <div key={o.key} className="rounded-lg border border-white/8 p-4">
            <div className="flex items-start justify-between gap-3 mb-3">
              <p className="font-body text-white/30 text-[11px]">
                Se guarda como <code className="text-gold/70">{o.key}</code>
              </p>
              <ControlesOrden
                indice={i}
                total={opciones.length}
                etiqueta="opción"
                onSubir={() =>
                  editar((d) => {
                    const c = d.norteOptions
                    ;[c[i - 1], c[i]] = [c[i], c[i - 1]]
                  })
                }
                onBajar={() =>
                  editar((d) => {
                    const c = d.norteOptions
                    ;[c[i], c[i + 1]] = [c[i + 1], c[i]]
                  })
                }
                onEliminar={
                  opciones.length > 1
                    ? () => {
                        if (
                          !confirm(
                            `¿Eliminar la opción "${o.label.slice(0, 60)}…"?\n\n` +
                              'Quienes ya la eligieron conservan su resultado, pero el ' +
                              'panel va a mostrar la clave en lugar del texto.',
                          )
                        )
                          return
                        editar((d) => { d.norteOptions.splice(i, 1) })
                      }
                    : null
                }
              />
            </div>
            <div className="flex flex-col gap-3">
              <Campo etiqueta="Texto de la opción">
                <Texto
                  value={o.label}
                  filas={3}
                  onChange={(v) => editar((d) => { d.norteOptions[i].label = v })}
                />
              </Campo>
              {!usaCruces && (
                <Campo
                  etiqueta="Cierre de la devolución"
                  ayuda="Lo que lee quien elige esta opción, al final de su informe."
                >
                  <Texto
                    value={o.closing}
                    filas={4}
                    onChange={(v) => editar((d) => { d.norteOptions[i].closing = v })}
                  />
                </Campo>
              )}
            </div>
          </div>
        ))}
      </div>

      {usaCruces && (
        <p className="font-body text-white/40 text-[11px] leading-relaxed">
          Este cuestionario arma el cierre combinando la opción elegida con el nivel
          alcanzado, así que no se escribe un cierre por opción: se edita abajo, en
          "Cierres combinados".
        </p>
      )}

      <button
        type="button"
        onClick={() =>
          editar((d) => {
            d.norteOptions = d.norteOptions ?? []
            d.norteOptions.push({
              key: `opcion${Date.now().toString(36)}`,
              label: 'Opción nueva',
              ...(usaCruces ? {} : { closing: '' }),
            })
          })
        }
        className="self-start inline-flex items-center gap-1.5 font-body text-xs text-white/45 hover:text-gold transition-colors"
      >
        <Plus size={14} /> Agregar opción
      </button>
    </>
  )
}

const NIVELES = [
  ['alto', 'Alto'],
  ['medio', 'Medio'],
  ['bajo', 'Bajo'],
  ['muyBajo', 'Muy bajo'],
]

/**
 * Los cierres que combinan el norte elegido con el nivel alcanzado.
 *
 * Sólo los usan los cuestionarios que los tienen definidos. La cantidad de
 * combinaciones es opciones × niveles, así que se muestran agrupadas por
 * opción para que no sea una lista plana de dieciséis bloques iguales.
 */
export function SeccionCruces({ def, editar }) {
  const cruces = def.cruces ?? []
  const opciones = def.norteOptions ?? []

  return (
    <>
      <p className="font-body text-white/40 text-[11px] leading-relaxed">
        Cada combinación de opción y nivel tiene su propio cierre. Si falta
        alguna, quien caiga ahí no ve cierre: conviene tenerlas todas escritas.
      </p>

      {opciones.map((o) => (
        <div key={o.key}>
          <p className="font-body font-semibold text-white/80 text-xs mb-2.5">
            {o.label.split(':')[0]}
          </p>
          <div className="flex flex-col gap-3">
            {NIVELES.map(([level, etiqueta]) => {
              const i = cruces.findIndex(
                (c) => c.norteKey === o.key && c.level === level,
              )
              if (i === -1) {
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() =>
                      editar((d) => {
                        d.cruces = d.cruces ?? []
                        d.cruces.push({
                          norteKey: o.key,
                          level,
                          lectura: '',
                          diagnostico: '',
                          primerPaso: '',
                        })
                      })
                    }
                    className="self-start inline-flex items-center gap-1.5 font-body text-xs text-amber-400/70 hover:text-gold transition-colors"
                  >
                    <Plus size={14} /> Falta el cierre para nivel {etiqueta.toLowerCase()}
                  </button>
                )
              }
              return (
                <div key={level} className="rounded-lg border border-white/8 p-4">
                  <p className="font-body text-white/35 text-[11px] mb-2.5">
                    Nivel {etiqueta.toLowerCase()}
                  </p>
                  <div className="flex flex-col gap-3">
                    <Texto
                      value={cruces[i].lectura}
                      filas={1}
                      placeholder="Título de la lectura"
                      onChange={(v) => editar((d) => { d.cruces[i].lectura = v })}
                    />
                    <Texto
                      value={cruces[i].diagnostico}
                      filas={4}
                      placeholder="Diagnóstico"
                      onChange={(v) => editar((d) => { d.cruces[i].diagnostico = v })}
                    />
                    <Texto
                      value={cruces[i].primerPaso}
                      filas={3}
                      placeholder="Primer paso sugerido"
                      onChange={(v) => editar((d) => { d.cruces[i].primerPaso = v })}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </>
  )
}

/**
 * Cómo se presenta el cuestionario en el sitio.
 *
 * Es lo que se lee en la página de Servicios antes de entrar: a quién está
 * dirigido, qué revisa y qué se lleva quien lo responde.
 */
export function SeccionPresentacionPublica({ def, editar }) {
  return (
    <>
      <Campo
        etiqueta="Nombre en el sitio"
        ayuda="Si se deja vacío se usa el título del cuestionario."
      >
        <Texto
          value={def.nombrePublico}
          filas={1}
          placeholder={def.title}
          onChange={(v) => editar((d) => { d.nombrePublico = v })}
        />
      </Campo>

      <Campo etiqueta="Bajada corta">
        <Texto
          value={def.subtitulo}
          filas={1}
          placeholder="La práctica de quien conduce el proceso"
          onChange={(v) => editar((d) => { d.subtitulo = v })}
        />
      </Campo>

      <Campo etiqueta="A quién está dirigido">
        <Texto
          value={def.orientadoA}
          filas={3}
          onChange={(v) => editar((d) => { d.orientadoA = v })}
        />
      </Campo>

      <ListaTextos
        etiqueta="Qué revisa"
        ayuda="Una idea por línea. Conviene que coincidan con los pilares del cuestionario."
        items={def.explora ?? []}
        filas={1}
        placeholder="Dirección, alineación estratégica y foco."
        onCambio={(v) => editar((d) => { d.explora = v })}
      />

      <Campo etiqueta="Qué se lleva quien lo responde">
        <Texto
          value={def.aporta}
          filas={3}
          onChange={(v) => editar((d) => { d.aporta = v })}
        />
      </Campo>

      <Campo
        etiqueta="Cómo se muestran los puntajes"
        ayuda={
          'Sólo cambia cómo se escriben: los cálculos y los cortes son los mismos. ' +
          'El promedio deja comparar pilares de distinto tamaño y hace que las brechas ' +
          'del 360° se lean solas.'
        }
      >
        <select
          value={def.escalaPresentacion ?? 'suma'}
          onChange={(e) =>
            editar((d) => {
              if (e.target.value === 'promedio') d.escalaPresentacion = 'promedio'
              else delete d.escalaPresentacion
            })
          }
          className={campo}
        >
          <option value="suma" className="bg-navy-deep text-white">
            Como suma — 22 / 25
          </option>
          <option value="promedio" className="bg-navy-deep text-white">
            Como promedio — 4,4 / 5,0
          </option>
        </select>
      </Campo>

      {def.escalaPresentacion === 'promedio' && (
        <p className="rounded-lg border border-sky-400/25 bg-sky-400/5 px-4 py-3 font-body text-sky-200/85 text-xs leading-relaxed">
          Los informes que ya se enviaron de este cuestionario también van a verse en promedio
          cuando alguien abra su enlace: el informe se arma de nuevo cada vez.
        </p>
      )}

      <Campo
        etiqueta="Nombre corto"
        ayuda="Se usa en el asunto de los correos y en el mensaje de WhatsApp."
      >
        <Texto
          value={def.shortName}
          filas={1}
          onChange={(v) => editar((d) => { d.shortName = v })}
        />
      </Campo>

      <Campo
        etiqueta="Bloque de la página de Servicios"
        ayuda={
          'Los cuestionarios que comparten bloque se ofrecen juntos, como un par de ' +
          'perspectivas. Si lo dejás vacío, este no aparece en ese bloque.'
        }
      >
        <select
          value={def.grupo ?? ''}
          onChange={(e) =>
            editar((d) => {
              if (e.target.value) d.grupo = e.target.value
              else delete d.grupo
            })
          }
          className={campo}
        >
          <option value="" className="bg-navy-deep">
            No agruparlo
          </option>
          <option value="gestion-desempeno" className="bg-navy-deep">
            Gestión del desempeño
          </option>
        </select>
      </Campo>
    </>
  )
}
