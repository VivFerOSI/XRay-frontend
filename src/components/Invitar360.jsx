import { useEffect, useMemo, useState } from 'react'
import { Check, Clock, Loader2, Send, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { stressTestApi } from '@/lib/stressTestApi'

const inputClass =
  'border-0 border-b-2 border-white/15 rounded-none bg-transparent shadow-none ' +
  'focus-visible:ring-0 focus-visible:border-gold text-white placeholder:text-white/25 ' +
  'font-body h-11 px-0 transition-colors duration-200'

const fecha = (d) =>
  new Date(d).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })

const emailValido = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

/** Una fila vacía por cada lugar disponible. */
const filasVacias = (n) => Array.from({ length: n }, () => ({ nombre: '', email: '' }))

/**
 * Invitar a evaluar, al pie del propio informe.
 *
 * Cuando el cuestionario define vínculos (jefatura, pares, equipo…), el
 * formulario se arma agrupado: cada grupo con su título y sus lugares. Eso es
 * lo que después permite comparar la mirada de cada uno por separado, en vez
 * de un promedio único.
 *
 * Cada grupo avisa cuántas respuestas necesita para mostrarse aparte. No es un
 * capricho: con una sola respuesta, el "promedio" del grupo es esa respuesta y
 * quien la dio queda expuesto. Decirlo de entrada evita que inviten a una
 * persona por grupo y después el informe no muestre lo que esperaban.
 *
 * Si la autoevaluación no admite 360° (el cuestionario no lo tiene habilitado
 * o le faltan los textos en tercera persona), el bloque no se muestra: no
 * tiene sentido ofrecer algo que va a fallar al enviarse.
 */
export default function Invitar360({ submissionId }) {
  const [estado, setEstado] = useState('cargando')
  const [ronda, setRonda] = useState(null)
  const [vinculos, setVinculos] = useState([])
  // Los textos los define el cuestionario: no es lo mismo invitar a quien te
  // conduce que a quien evaluaste.
  const [textos, setTextos] = useState(null)
  /** { [keyDelGrupo | '__todos']: [{nombre, email}] } */
  const [grupos, setGrupos] = useState({})
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    stressTestApi
      .estado360(submissionId)
      .then((d) => {
        // El cuestionario puede no tener 360° habilitado, o faltarle los
        // textos en tercera persona: ahí no se ofrece nada.
        if (!d.disponible) {
          setEstado('oculto')
          return
        }
        setVinculos(d.vinculos ?? [])
        setTextos(d.textos ?? null)
        if (d.existe) {
          setRonda(d)
          setEstado('enviada')
          return
        }
        setGrupos(
          (d.vinculos ?? []).length > 0
            ? Object.fromEntries(d.vinculos.map((v) => [v.key, filasVacias(v.max)]))
            : { __todos: filasVacias(d.maxEvaluadores ?? 3) },
        )
        setEstado('formulario')
      })
      // Si el estado no se puede consultar, se oculta el bloque en lugar de
      // mostrar un error en medio del informe.
      .catch(() => setEstado('oculto'))
  }, [submissionId])

  /** Las filas completas de cada grupo, listas para enviar. */
  const completas = useMemo(
    () =>
      Object.entries(grupos).flatMap(([key, filas]) =>
        filas
          .filter((f) => f.nombre.trim() && emailValido(f.email))
          .map((f) => ({
            nombre: f.nombre.trim(),
            email: f.email.trim(),
            ...(key === '__todos' ? {} : { vinculo: key }),
          })),
      ),
    [grupos],
  )

  function cambiar(key, i, campo, valor) {
    setGrupos((g) => ({
      ...g,
      [key]: g[key].map((f, j) => (j === i ? { ...f, [campo]: valor } : f)),
    }))
  }

  async function invitar() {
    setEnviando(true)
    setError('')
    try {
      const r = await stressTestApi.invitar360(submissionId, completas)
      setRonda({
        existe: true,
        estado: 'abierta',
        venceEl: r.venceEl,
        evaluadores: r.invitados,
      })
      setEstado('enviada')
    } catch (e) {
      setError(e.message)
    } finally {
      setEnviando(false)
    }
  }

  if (estado === 'oculto' || estado === 'cargando') return null

  // ── Ronda ya enviada: el seguimiento ──
  if (estado === 'enviada' && ronda) {
    const respondieron = ronda.evaluadores.filter((e) => e.estado === 'respondido').length
    const nombreVinculo = Object.fromEntries(vinculos.map((v) => [v.key, v.label]))

    return (
      <div className="rounded-2xl border border-white/10 bg-white/3 p-6 mt-12 mb-10 no-print">
        <h2 className="font-display font-bold text-white text-xl mb-1">Tu evaluación 360°</h2>
        <p className="font-body text-white/50 text-sm mb-5">
          {ronda.estado === 'cerrada'
            ? 'La ronda se cerró. Te enviamos el informe comparativo por correo.'
            : `Invitaste a ${ronda.evaluadores.length} personas. Respondieron ${respondieron}.`}
        </p>

        <div className="flex flex-col gap-2 mb-5">
          {ronda.evaluadores.map((e) => (
            <div key={e.email} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-body text-white/80 text-sm truncate">
                  {e.nombre}
                  {e.vinculo && nombreVinculo[e.vinculo] && (
                    <span className="text-white/35"> · {nombreVinculo[e.vinculo]}</span>
                  )}
                </p>
                <p className="font-body text-white/35 text-xs truncate">{e.email}</p>
              </div>
              {e.estado === 'respondido' ? (
                <span className="flex items-center gap-1.5 font-body text-emerald-400 text-xs shrink-0">
                  <Check size={14} /> Respondió
                </span>
              ) : (
                <span className="flex items-center gap-1.5 font-body text-white/35 text-xs shrink-0">
                  <Clock size={14} /> Pendiente
                </span>
              )}
            </div>
          ))}
        </div>

        {ronda.estado !== 'cerrada' && (
          <p className="font-body text-white/35 text-xs">
            Tienen tiempo hasta el {fecha(ronda.venceEl)}. Cuando respondan todos —o al vencer el
            plazo— te mandamos el informe comparativo.
          </p>
        )}
      </div>
    )
  }

  // ── El formulario ──
  const porGrupos = vinculos.length > 0
  const lugares = porGrupos
    ? vinculos.reduce((n, v) => n + v.max, 0)
    : (grupos.__todos?.length ?? 0)

  const filasDe = (key, filas, obligatoriaLaPrimera) => (
    <div className="flex flex-col gap-4">
      {filas.map((f, i) => (
        <div key={i} className="grid sm:grid-cols-2 gap-3">
          <Input
            value={f.nombre}
            onChange={(e) => cambiar(key, i, 'nombre', e.target.value)}
            placeholder={`Nombre ${i === 0 && obligatoriaLaPrimera ? '' : '(opcional)'}`.trim()}
            maxLength={80}
            className={inputClass}
          />
          <Input
            type="email"
            value={f.email}
            onChange={(e) => cambiar(key, i, 'email', e.target.value)}
            placeholder="Correo"
            maxLength={120}
            className={inputClass}
          />
        </div>
      ))}
    </div>
  )

  return (
    <div className="rounded-2xl border border-gold/25 bg-white/3 p-6 mt-12 mb-10 no-print">
      <div className="flex items-start gap-3 mb-2">
        <UserPlus className="text-gold shrink-0 mt-0.5" size={20} />
        <div>
          <h2 className="font-display font-bold text-white text-xl">
            {textos?.titulo ?? 'Sumá la mirada de tu equipo'}
          </h2>
          <p className="font-body text-white/55 text-sm mt-1.5 leading-relaxed">
            {textos?.texto ??
              'Lo que acabás de ver es tu propia percepción. Invitá a personas que trabajen con vos a responder las mismas preguntas sobre tu gestión.'}
            {porGrupos && (
              <> Separalas por su relación con vos: así vas a ver qué piensa cada grupo.</>
            )}
          </p>
          <p className="font-body text-white/35 text-xs mt-2">
            Hasta {lugares} {lugares === 1 ? 'persona' : 'personas'}.
          </p>
        </div>
      </div>

      {porGrupos ? (
        <div className="flex flex-col gap-7 mt-7">
          {vinculos.map((v) => {
            const cargadas = (grupos[v.key] ?? []).filter(
              (f) => f.nombre.trim() && emailValido(f.email),
            ).length
            // Avisa antes de enviar, no después: un grupo con menos respuestas
            // que su mínimo no se muestra por separado en el informe.
            const corto = cargadas > 0 && cargadas < v.minimo
            return (
              <section key={v.key}>
                <div className="flex items-baseline justify-between gap-3 mb-1 flex-wrap">
                  <h3 className="font-body font-semibold text-gold text-sm">{v.label}</h3>
                  <p
                    className={`font-body text-xs ${corto ? 'text-amber-400/90' : 'text-white/30'}`}
                  >
                    {corto
                      ? `Con ${cargadas} no alcanza: hacen falta ${v.minimo} para verlo aparte`
                      : `Hasta ${v.max} · se muestra aparte desde ${v.minimo} respuestas`}
                  </p>
                </div>
                {v.ayuda && (
                  <p className="font-body text-white/40 text-xs mb-3.5">{v.ayuda}</p>
                )}
                {filasDe(v.key, grupos[v.key] ?? [], false)}
              </section>
            )
          })}
        </div>
      ) : (
        <div className="mt-6">{filasDe('__todos', grupos.__todos ?? [], true)}</div>
      )}

      {error && <p role="alert" className="font-body text-rose-400 text-sm mt-5">{error}</p>}

      <div className="flex items-center justify-between gap-4 mt-8 flex-wrap">
        <p className="font-body text-white/30 text-xs">
          {completas.length === 0
            ? 'Completá al menos una persona'
            : `${completas.length} ${completas.length === 1 ? 'persona' : 'personas'} para invitar`}
        </p>
        <Button
          onClick={invitar}
          disabled={completas.length === 0 || enviando}
          className="bg-gold text-white hover:bg-gold/90 border-0 rounded-full px-7 h-11 font-body font-semibold text-sm gap-2 disabled:opacity-40"
        >
          {enviando ? (
            <><Loader2 className="animate-spin" size={16} /> Enviando…</>
          ) : (
            <>Enviar invitaciones <Send size={15} /></>
          )}
        </Button>
      </div>
    </div>
  )
}
