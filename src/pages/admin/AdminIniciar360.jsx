import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Check, Loader2, Search, Send, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { adminApi } from '@/lib/adminApi'

const campo =
  'w-full bg-white/4 border border-white/10 rounded-lg px-3 py-2.5 text-white font-body text-sm ' +
  'focus:outline-none focus:border-gold transition-colors duration-150'

const emailValido = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

const filasVacias = (n) => Array.from({ length: n }, () => ({ nombre: '', email: '' }))

const fecha = (d) => new Date(d).toLocaleDateString('es-AR')

/**
 * Armar una evaluación 360° desde el panel.
 *
 * Hasta ahora la ronda sólo podía iniciarla la propia persona evaluada desde
 * su informe. Esto permite que la organice la empresa: el caso real es una
 * jefatura que quiere evaluar a varias personas y recibir ella los informes.
 *
 * Sólo se puede elegir entre quienes **ya completaron la autoevaluación**: es
 * la mitad que se compara, sin ella no hay nada contra qué contrastar. Y entre
 * quienes todavía no tienen ronda, porque hay una sola por autoevaluación.
 */
export default function AdminIniciar360() {
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [estado, setEstado] = useState('cargando')
  const [error, setError] = useState('')
  const [datos, setDatos] = useState({ items: [], cuestionarios: [] })
  const [busqueda, setBusqueda] = useState('')
  const [elegido, setElegido] = useState(null)
  /** { [keyDelGrupo | '__todos']: [{nombre, email}] } */
  const [grupos, setGrupos] = useState({})
  const [enviando, setEnviando] = useState(false)

  async function cargar(q) {
    setEstado('cargando')
    try {
      const d = await adminApi.candidatos360(q)
      setDatos(d)
      setEstado('ok')
      return d
    } catch (e) {
      setError(e.message)
      setEstado('error')
      return null
    }
  }

  // Si se llega desde la ficha de una persona, ya viene elegida.
  useEffect(() => {
    const inicial = params.get('submissionId')
    cargar().then((d) => {
      if (!d || !inicial) return
      const encontrado = d.items.find((i) => i.submissionId === inicial)
      if (encontrado) elegir(encontrado, d)
    })
    // Sólo al montar: después el usuario busca y elige a mano.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** El cuestionario de la persona elegida, con sus grupos. */
  const cuestionario = useMemo(
    () => datos.cuestionarios.find((c) => c.key === elegido?.assessmentKey),
    [datos, elegido],
  )

  function elegir(persona, d = datos) {
    const c = d.cuestionarios.find((x) => x.key === persona.assessmentKey)
    setElegido(persona)
    setError('')
    setGrupos(
      (c?.vinculos ?? []).length > 0
        ? Object.fromEntries(c.vinculos.map((v) => [v.key, filasVacias(v.max)]))
        : { __todos: filasVacias(c?.maxEvaluadores ?? 3) },
    )
  }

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

  function cambiar(key, i, c, v) {
    setGrupos((g) => ({
      ...g,
      [key]: g[key].map((f, j) => (j === i ? { ...f, [c]: v } : f)),
    }))
  }

  async function enviar() {
    setEnviando(true)
    setError('')
    try {
      await adminApi.iniciar360(elegido.submissionId, completas)
      navigate(`/admin/evaluaciones-360/${elegido.submissionId}`)
    } catch (e) {
      setError(e.message)
      setEnviando(false)
    }
  }

  const filasDe = (key, filas) => (
    <div className="flex flex-col gap-3">
      {filas.map((f, i) => (
        <div key={i} className="grid sm:grid-cols-2 gap-3">
          <input
            value={f.nombre}
            onChange={(e) => cambiar(key, i, 'nombre', e.target.value)}
            placeholder="Nombre"
            maxLength={80}
            className={campo}
          />
          <input
            type="email"
            value={f.email}
            onChange={(e) => cambiar(key, i, 'email', e.target.value)}
            placeholder="Correo"
            maxLength={120}
            className={campo}
          />
        </div>
      ))}
    </div>
  )

  return (
    <div className="max-w-3xl pb-10">
      <Link
        to="/admin/evaluaciones-360"
        className="inline-flex items-center gap-1.5 font-body text-white/40 text-xs hover:text-gold mb-5"
      >
        <ArrowLeft size={14} /> Evaluaciones 360°
      </Link>

      <h1 className="font-display font-bold text-white text-2xl mb-2">
        Nueva evaluación 360°
      </h1>
      <p className="font-body text-white/50 text-sm mb-7">
        Elegí a quién se va a evaluar y cargá a las personas que van a responder sobre su
        gestión. Les llega una invitación por correo con su propio enlace.
      </p>

      {/* Paso 1: a quién se evalúa */}
      <section className="rounded-xl border border-white/10 bg-white/3 p-5 mb-4">
        <h2 className="font-body font-semibold text-white text-sm mb-1">
          1. A quién se va a evaluar
        </h2>
        <p className="font-body text-white/40 text-xs mb-4">
          Sólo aparecen quienes ya completaron una autoevaluación que admite 360° y todavía no
          tienen una ronda. Su autoevaluación es la mitad que se compara.
        </p>

        {elegido ? (
          <div className="flex items-start justify-between gap-4 rounded-lg border border-gold/30 bg-gold/5 p-4">
            <div className="min-w-0">
              <p className="font-body font-semibold text-white text-sm">{elegido.nombre}</p>
              <p className="font-body text-white/45 text-xs mt-0.5">{elegido.email}</p>
              <p className="font-body text-white/35 text-xs mt-1.5">
                {elegido.assessmentNombre} · {fecha(elegido.createdAt)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setElegido(null)
                setGrupos({})
              }}
              className="font-body text-xs text-white/40 hover:text-gold transition-colors shrink-0"
            >
              Cambiar
            </button>
          </div>
        ) : (
          <>
            <div className="relative mb-4">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 pointer-events-none"
              />
              <input
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && cargar(busqueda)}
                placeholder="Buscar por nombre o correo"
                className={`${campo} pl-9`}
              />
            </div>

            {estado === 'cargando' && (
              <p className="flex items-center gap-2 font-body text-white/60 text-sm">
                <Loader2 className="animate-spin" size={16} /> Cargando…
              </p>
            )}

            {estado === 'ok' && datos.items.length === 0 && (
              <p className="font-body text-white/45 text-sm leading-relaxed">
                {busqueda
                  ? 'No hay nadie con ese nombre o correo.'
                  : 'Todavía no hay a quién evaluar. Hace falta que alguien complete una ' +
                    'autoevaluación de un cuestionario que tenga el 360° habilitado y sus ' +
                    'afirmaciones en tercera persona cargadas.'}
              </p>
            )}

            {estado === 'ok' && datos.items.length > 0 && (
              <div className="flex flex-col gap-2 max-h-80 overflow-y-auto">
                {datos.items.map((i) => (
                  <button
                    key={i.submissionId}
                    type="button"
                    onClick={() => elegir(i)}
                    className="text-left rounded-lg border border-white/8 p-3.5 hover:border-gold/40 hover:bg-white/3 transition-colors"
                  >
                    <p className="font-body text-white text-sm">{i.nombre}</p>
                    <p className="font-body text-white/40 text-xs mt-0.5">{i.email}</p>
                    <p className="font-body text-white/30 text-xs mt-1">
                      {i.assessmentNombre} · {fecha(i.createdAt)}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* Paso 2: quiénes evalúan */}
      {elegido && (
        <section className="rounded-xl border border-white/10 bg-white/3 p-5 mb-4">
          <h2 className="font-body font-semibold text-white text-sm mb-1">
            2. Quiénes la van a evaluar
          </h2>
          <p className="font-body text-white/40 text-xs mb-5">
            Sus respuestas son anónimas: el informe muestra el promedio, nunca quién dijo qué.
          </p>

          {(cuestionario?.vinculos ?? []).length > 0 ? (
            <div className="flex flex-col gap-6">
              {cuestionario.vinculos.map((v) => {
                const cargadas = (grupos[v.key] ?? []).filter(
                  (f) => f.nombre.trim() && emailValido(f.email),
                ).length
                // Se avisa antes de enviar: un grupo con menos respuestas que
                // su mínimo no se muestra por separado en el informe.
                const corto = cargadas > 0 && cargadas < v.minimo
                return (
                  <div key={v.key}>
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
                      <p className="font-body text-white/40 text-xs mb-3">{v.ayuda}</p>
                    )}
                    {filasDe(v.key, grupos[v.key] ?? [])}
                  </div>
                )
              })}
            </div>
          ) : (
            filasDe('__todos', grupos.__todos ?? [])
          )}
        </section>
      )}

      {error && (
        <p
          role="alert"
          className="font-body text-rose-400 text-sm mb-4 flex items-start gap-1.5"
        >
          <TriangleAlert size={15} className="shrink-0 mt-0.5" /> {error}
        </p>
      )}

      {elegido && (
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <p className="font-body text-white/35 text-xs">
            {completas.length === 0
              ? 'Cargá al menos una persona'
              : `Se van a enviar ${completas.length} ${
                  completas.length === 1 ? 'invitación' : 'invitaciones'
                }`}
          </p>
          <Button
            onClick={enviar}
            disabled={completas.length === 0 || enviando}
            className="bg-gold text-white hover:bg-gold/90 border-0 rounded-full px-6 h-10 font-body font-semibold text-xs gap-2 disabled:opacity-40"
          >
            {enviando ? (
              <><Loader2 className="animate-spin" size={14} /> Enviando…</>
            ) : (
              <><Send size={14} /> Enviar invitaciones</>
            )}
          </Button>
        </div>
      )}

      {elegido && cuestionario && (
        <p className="font-body text-white/30 text-[11px] leading-relaxed mt-5 flex items-start gap-1.5">
          <Check size={13} className="shrink-0 mt-0.5" />
          El informe comparativo se envía cuando responden todas o al vencer el plazo, lo que
          pase primero. A dónde llega se configura en el cuestionario.
        </p>
      )}
    </div>
  )
}
