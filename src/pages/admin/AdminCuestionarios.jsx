import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { adminApi } from '@/lib/adminApi'
import Guia from './Guia'

const campo =
  'w-full bg-white/4 border border-white/10 rounded-lg px-3 py-2.5 text-white font-body text-sm ' +
  'focus:outline-none focus:border-gold transition-colors duration-150'

const iconBtn =
  'p-2 rounded-lg text-white/35 hover:text-gold hover:bg-white/8 ' +
  'disabled:opacity-20 disabled:hover:text-white/35 disabled:hover:bg-transparent ' +
  'transition-colors duration-150'

/**
 * Formulario de alta.
 *
 * "Copiar de" es la forma habitual de empezar: replicar un cuestionario que ya
 * funciona y cambiarle los textos cuesta mucho menos que escribir pilares,
 * bandas y niveles desde cero.
 */
function FormularioNuevo({ existentes, onCrear, onCancelar }) {
  const [title, setTitle] = useState('')
  const [copiarDe, setCopiarDe] = useState('')
  const [creando, setCreando] = useState(false)
  const [error, setError] = useState('')

  async function enviar(e) {
    e.preventDefault()
    if (title.trim().length < 3) {
      setError('Poné un título de al menos 3 caracteres.')
      return
    }
    setCreando(true)
    setError('')
    try {
      await onCrear(title.trim(), copiarDe || undefined)
    } catch (err) {
      setError(err.message)
      setCreando(false)
    }
  }

  return (
    <form
      onSubmit={enviar}
      className="rounded-xl border border-gold/30 bg-gold/5 p-5 mb-5"
    >
      <div className="flex items-start justify-between gap-4 mb-4">
        <h2 className="font-body font-semibold text-white text-sm">Nuevo cuestionario</h2>
        <button
          type="button"
          onClick={onCancelar}
          className="text-white/35 hover:text-white transition-colors"
          aria-label="Cancelar"
        >
          <X size={16} />
        </button>
      </div>

      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="font-body text-[11px] uppercase tracking-wider text-white/40">
            Título
          </span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Stress Test de…"
            className={campo}
            autoFocus
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-body text-[11px] uppercase tracking-wider text-white/40">
            Contenido inicial
          </span>
          <select
            value={copiarDe}
            onChange={(e) => setCopiarDe(e.target.value)}
            className={campo}
          >
            {/*
              El desplegable nativo no hereda el fondo del panel: sin esto las
              opciones salen con texto claro sobre blanco y no se leen.
            */}
            <option value="" className="bg-navy-deep text-white">
              Empezar desde una plantilla vacía
            </option>
            {existentes.map((a) => (
              <option key={a.key} value={a.key} className="bg-navy-deep text-white">
                Copiar de: {a.title}
              </option>
            ))}
          </select>
          <span className="font-body text-white/30 text-[11px]">
            {copiarDe
              ? 'Se replican pilares, afirmaciones, bandas y textos. Después cambiás lo que quieras.'
              : 'Arranca con un pilar y tres afirmaciones de ejemplo, listo para editar.'}
          </span>
        </label>

        {error && (
          <p role="alert" className="font-body text-rose-400 text-xs flex items-start gap-1.5">
            <TriangleAlert size={14} className="shrink-0 mt-0.5" /> {error}
          </p>
        )}

        <div className="flex items-center gap-3">
          <Button
            type="submit"
            disabled={creando}
            className="bg-gold text-white hover:bg-gold/90 border-0 rounded-full px-5 h-9 font-body font-semibold text-xs gap-2 disabled:opacity-40"
          >
            {creando ? <Loader2 className="animate-spin" size={14} /> : <Plus size={14} />}
            Crear y editar
          </Button>
          <p className="font-body text-white/30 text-[11px]">
            Nace escondido: no se ofrece en el sitio hasta que lo publiques.
          </p>
        </div>
      </div>
    </form>
  )
}

export default function AdminCuestionarios() {
  const navigate = useNavigate()
  const [estado, setEstado] = useState('cargando')
  const [items, setItems] = useState([])
  const [error, setError] = useState('')
  const [nuevo, setNuevo] = useState(false)
  const [ocupado, setOcupado] = useState(null)

  async function recargar() {
    setItems(await adminApi.assessments())
  }

  useEffect(() => {
    adminApi
      .assessments()
      .then((d) => {
        setItems(d)
        setEstado('ok')
      })
      .catch((e) => {
        setError(e.message)
        setEstado('error')
      })
  }, [])

  async function crear(title, copiarDe) {
    const creado = await adminApi.crearAssessment(title, copiarDe)
    // Directo a editarlo: un cuestionario recién creado no sirve de nada
    // hasta que le cambien los textos.
    navigate(`/admin/cuestionarios/${creado.key}`)
  }

  /** Ejecuta una acción sobre una fila mostrando su estado y recargando. */
  async function accion(key, fn) {
    setOcupado(key)
    setError('')
    try {
      await fn()
      await recargar()
    } catch (e) {
      setError(e.message)
    } finally {
      setOcupado(null)
    }
  }

  function publicar(a) {
    if (
      a.activo &&
      !confirm(
        `¿Esconder "${a.title}"?\n\nDeja de ofrecerse en el sitio y su link responde ` +
          'como página inexistente. Los resultados ya guardados no se tocan.',
      )
    )
      return
    accion(a.key, () => adminApi.publicarAssessment(a.key, !a.activo))
  }

  function eliminar(a) {
    if (
      !confirm(
        `¿Eliminar "${a.title}"?\n\nEsto no se puede deshacer. Si ya tiene ` +
          'respuestas guardadas el sistema no va a dejarte: en ese caso escondelo.',
      )
    )
      return
    accion(a.key, () => adminApi.eliminarAssessment(a.key))
  }

  function mover(indice, delta) {
    const keys = items.map((a) => a.key)
    const [k] = keys.splice(indice, 1)
    keys.splice(indice + delta, 0, k)
    accion(items[indice].key, () => adminApi.reordenarAssessments(keys))
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-start justify-between gap-4 mb-2 flex-wrap">
        <h1 className="font-display font-bold text-white text-2xl">Cuestionarios</h1>
        {!nuevo && (
          <Button
            data-guia="crear"
            onClick={() => setNuevo(true)}
            className="bg-gold text-white hover:bg-gold/90 border-0 rounded-full px-5 h-9 font-body font-semibold text-xs gap-2"
          >
            <Plus size={14} /> Crear cuestionario
          </Button>
        )}
      </div>
      <p className="font-body text-white/50 text-sm mb-5">
        Creá, editá y publicá las autoevaluaciones. Los cambios se ven en el sitio al instante.
      </p>

      <div className="mb-5">
        <Guia tema="cuestionarios" listo={estado === 'ok'} />
      </div>

      {nuevo && (
        <FormularioNuevo
          existentes={items}
          onCrear={crear}
          onCancelar={() => setNuevo(false)}
        />
      )}

      {estado === 'cargando' && (
        <p className="flex items-center gap-2 font-body text-white/60 text-sm">
          <Loader2 className="animate-spin" size={16} /> Cargando…
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="font-body text-rose-400 text-sm mb-4 flex items-start gap-1.5"
        >
          <TriangleAlert size={15} className="shrink-0 mt-0.5" /> {error}
        </p>
      )}

      {estado === 'ok' && (
        <div className="flex flex-col gap-3">
          {items.map((a, i) => (
            <div
              key={a.key}
              data-guia={i === 0 ? 'fila' : undefined}
              className={`group rounded-xl border bg-white/3 p-5 transition-colors duration-200 ${
                a.activo
                  ? 'border-white/10 hover:border-gold/40'
                  : 'border-amber-400/20 hover:border-amber-400/40'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <Link to={`/admin/cuestionarios/${a.key}`} className="min-w-0 flex-1">
                  <p className="font-body font-semibold text-white text-sm mb-1">
                    {a.title}
                  </p>
                  <p className="font-body text-white/45 text-xs">
                    {a.pilares} {a.pilares === 1 ? 'pilar' : 'pilares'} · {a.preguntas}{' '}
                    afirmaciones · puntaje de {a.preguntas} a {a.preguntas * 5}
                    {!a.activo && (
                      <span className="text-amber-400"> · escondido</span>
                    )}
                  </p>
                  <p className="font-body text-white/30 text-xs mt-1.5">
                    Última edición: {new Date(a.updatedAt).toLocaleString('es-AR')}
                  </p>
                </Link>

                <div className="flex items-center gap-0.5 shrink-0">
                  {ocupado === a.key ? (
                    <Loader2 className="animate-spin text-gold m-2" size={15} />
                  ) : (
                    <>
                      <button
                        type="button"
                        data-guia={i === 0 ? 'orden' : undefined}
                        onClick={() => mover(i, -1)}
                        disabled={i === 0}
                        className={iconBtn}
                        title="Subir"
                        aria-label="Subir"
                      >
                        <ChevronUp size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => mover(i, 1)}
                        disabled={i === items.length - 1}
                        className={iconBtn}
                        title="Bajar"
                        aria-label="Bajar"
                      >
                        <ChevronDown size={15} />
                      </button>
                      <button
                        type="button"
                        data-guia={i === 0 ? 'publicar' : undefined}
                        onClick={() => publicar(a)}
                        className={iconBtn}
                        title={a.activo ? 'Esconder del sitio' : 'Publicar en el sitio'}
                        aria-label={a.activo ? 'Esconder' : 'Publicar'}
                      >
                        {a.activo ? <Eye size={15} /> : <EyeOff size={15} />}
                      </button>
                      <button
                        type="button"
                        data-guia={i === 0 ? 'duplicar' : undefined}
                        onClick={() =>
                          accion(a.key, () =>
                            adminApi
                              .crearAssessment(`${a.title} (copia)`, a.key)
                              .then((c) => navigate(`/admin/cuestionarios/${c.key}`)),
                          )
                        }
                        className={iconBtn}
                        title="Duplicar"
                        aria-label="Duplicar"
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        type="button"
                        data-guia={i === 0 ? 'eliminar' : undefined}
                        onClick={() => eliminar(a)}
                        className={`${iconBtn} hover:text-rose-400`}
                        title="Eliminar"
                        aria-label="Eliminar"
                      >
                        <Trash2 size={14} />
                      </button>
                      <Link
                        to={`/admin/cuestionarios/${a.key}`}
                        className="flex items-center gap-1.5 font-body text-xs text-white/40 hover:text-gold transition-colors ml-1.5"
                      >
                        <Pencil size={14} /> Editar
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
