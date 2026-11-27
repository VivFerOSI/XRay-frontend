import { useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, ChevronDown, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import ResultadoStressTest from '@/components/ResultadoStressTest'
import { stressTestApi } from '@/lib/stressTestApi'

const inputClass =
  'border-0 border-b-2 border-white/15 rounded-none bg-transparent shadow-none ' +
  'focus-visible:ring-0 focus-visible:border-gold text-white placeholder:text-white/25 ' +
  'font-body h-12 px-0 transition-colors duration-200'

export default function Autoevaluacion() {
  // `key` viene de /autoevaluacion/:key. Sin él se sirve el cuestionario
  // por defecto, que es la ruta que ya estaba publicada.
  const { key } = useParams()
  // `?seguimiento=1` pide la segunda vuelta: el mismo cuestionario más las
  // preguntas sobre cuánto cambió cada pilar. El enlace lo manda la empresa.
  const [params] = useSearchParams()
  const seguimiento = params.get('seguimiento') === '1'
  const [phase, setPhase] = useState('loading') // loading|error|intro|datos|quiz|extras|contacto|result
  const [content, setContent] = useState(null)
  const [org, setOrg] = useState({})
  const [answers, setAnswers] = useState({}) // questionId -> 1..5
  const [pilarStep, setPilarStep] = useState(0)
  const [norte, setNorte] = useState('')
  const [abiertas, setAbiertas] = useState({}) // key -> texto
  const [retros, setRetros] = useState({}) // pilarKey -> 1..n
  const [contacto, setContacto] = useState({ nombreContacto: '', email: '', telefono: '' })
  const [consent, setConsent] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // Se enciende al primer intento de enviar: recién ahí se marca lo que falta.
  // Antes de intentar, señalar errores sería regañar a quien todavía está
  // completando el formulario.
  const [intento, setIntento] = useState(false)

  useEffect(() => {
    stressTestApi
      .content(key, seguimiento)
      .then((data) => {
        setContent(data)
        setPhase('intro')
      })
      .catch((e) => {
        setError(e.message)
        setPhase('error')
      })
  }, [key])

  // Al cambiar de paso o bloque, subir al inicio del formulario.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [phase, pilarStep])

  const pilares = content?.pilares ?? []
  const currentPilar = pilares[pilarStep]

  // Cada cuestionario define qué datos son obligatorios: en el de líderes,
  // el nombre de la organización es opcional.
  const orgComplete = useMemo(
    () =>
      (content?.orgFields ?? [])
        .filter((f) => !f.optional)
        .every((f) => (org[f.key] ?? '').trim() !== ''),
    [org, content],
  )
  const pilarComplete = currentPilar?.questions.every((q) => answers[q.id]) ?? false

  // El paso intermedio existe sólo si el cuestionario pide algo ahí: texto
  // libre, o cuánto cambió cada pilar en la segunda vuelta.
  const preguntasAbiertas = content?.preguntasAbiertas ?? []
  const retroPreguntas = content?.seguimiento?.preguntas ?? []
  const escalaRetro = content?.seguimiento?.escala ?? []
  const hayExtras = preguntasAbiertas.length > 0 || retroPreguntas.length > 0
  const extrasCompleto =
    retroPreguntas.every((r) => retros[r.pilarKey]) &&
    preguntasAbiertas
      .filter((q) => q.obligatoria)
      .every((q) => (abiertas[q.key] ?? '').trim())
  /**
   * Qué falta para poder enviar, en palabras.
   *
   * El botón deshabilitado no alcanza: la pregunta del norte queda arriba de
   * todo y, al completar los datos de contacto, se pierde de vista. Más de una
   * persona creyó que el botón estaba roto cuando en realidad le faltaba
   * elegir el norte.
   */
  const faltantes = [
    !norte && 'elegir tu norte',
    !contacto.nombreContacto.trim() && 'tu nombre',
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contacto.email) && 'un correo válido',
    !consent && 'aceptar el uso de tus datos',
  ].filter(Boolean)
  const contactoComplete = faltantes.length === 0

  async function handleSubmit() {
    // El botón nunca queda mudo: si falta algo, lleva hasta ahí en vez de
    // dejar a la persona adivinando por qué no pasa nada.
    if (faltantes.length > 0) {
      setIntento(true)
      const destino = !norte ? 'paso-norte' : 'paso-contacto'
      document.getElementById(destino)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
      return
    }

    setError('')
    setBusy(true)
    try {
      // Los cuatro datos originales tienen columna propia en la base; los
      // campos agregados desde el panel viajan juntos en `datosExtra`.
      const COLUMNAS_PROPIAS = ['nombreEmprendimiento', 'sector', 'antiguedad', 'tamanoEquipo']
      const propios = {}
      const datosExtra = {}
      for (const [k, v] of Object.entries(org)) {
        if (COLUMNAS_PROPIAS.includes(k)) propios[k] = v
        else if (String(v ?? '').trim()) datosExtra[k] = String(v).trim()
      }

      const payload = {
        nombreEmprendimiento: '',
        sector: '',
        antiguedad: '',
        tamanoEquipo: '',
        ...propios,
        ...(Object.keys(datosExtra).length > 0 ? { datosExtra } : {}),
        nombreContacto: contacto.nombreContacto.trim(),
        email: contacto.email.trim(),
        telefono: contacto.telefono.trim() || undefined,
        consent,
        norte,
        answers: Object.entries(answers).map(([id, value]) => ({
          questionId: Number(id),
          value,
        })),
        // Sólo lo que este cuestionario pidió: una clave suelta no viaja.
        ...(preguntasAbiertas.length > 0
          ? {
              respuestasAbiertas: Object.fromEntries(
                preguntasAbiertas
                  .map((q) => [q.key, (abiertas[q.key] ?? '').trim()])
                  .filter(([, v]) => v),
              ),
            }
          : {}),
        ...(retroPreguntas.length > 0
          ? { retrospectivas: retros, esSeguimiento: true }
          : {}),
      }
      const data = await stressTestApi.submit(payload, key)
      setResult(data.result)
      setPhase('result')
      window.scrollTo(0, 0)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="relative bg-navy-deep min-h-screen overflow-hidden">
      <div className="absolute -top-24 -right-40 w-120 h-120 rounded-full bg-navy-mid/20 blur-3xl pointer-events-none" />
      <div className="relative max-w-3xl mx-auto px-8 pt-36 pb-28">

        {phase === 'loading' && (
          <div className="flex items-center justify-center py-32 text-white/60 gap-3">
            <Loader2 className="animate-spin" size={22} /> Cargando…
          </div>
        )}

        {phase === 'error' && (
          <div className="text-center py-24">
            <p className="font-body text-rose-300 mb-6">{error}</p>
            <p className="font-body text-white/50 text-sm">
              El diagnóstico no está disponible en este momento. Volvé a intentar más tarde.
            </p>
          </div>
        )}

        {/* ── INTRO ── */}
        {phase === 'intro' && content && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
            <p className="font-body font-semibold text-gold tracking-[0.2em] text-[11px] uppercase mb-4">
              Diagnóstico
            </p>
            <h1 className="font-display font-bold text-white text-3xl lg:text-4xl leading-tight mb-3">
              {content.nombrePublico ?? content.title}
            </h1>
            {content.subtitulo && (
              <p className="font-body text-gold text-base mb-6">{content.subtitulo}</p>
            )}
            <p className="font-body text-white/65 text-base leading-relaxed mb-10 max-w-xl mx-auto">
              {content.orientadoA ?? content.intro}
            </p>

            {/* Qué revisa y qué deja. Sólo lo traen los cuestionarios de
                gestión del desempeño; el del emprendimiento va sin esto. */}
            {(content.explora?.length > 0 || content.aporta) && (
              <div className="grid sm:grid-cols-2 gap-4 text-left max-w-2xl mx-auto mb-10">
                {content.explora?.length > 0 && (
                  <div className="rounded-2xl border border-white/10 bg-white/3 p-6">
                    <p className="font-body font-semibold text-[11px] uppercase tracking-[0.2em] text-gold mb-4">
                      Explora
                    </p>
                    <ul className="flex flex-col gap-2.5">
                      {content.explora.map((t) => (
                        <li key={t} className="flex gap-2.5 font-body text-white/70 text-sm leading-relaxed">
                          <Check className="text-gold shrink-0 mt-0.5" size={15} />
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {content.aporta && (
                  <div className="rounded-2xl border border-gold/25 bg-gold/5 p-6">
                    <p className="font-body font-semibold text-[11px] uppercase tracking-[0.2em] text-gold mb-4">
                      Aporta
                    </p>
                    <p className="font-body text-white/70 text-sm leading-relaxed">{content.aporta}</p>
                  </div>
                )}
              </div>
            )}

            {/* Con la presentación larga arriba, el detalle operativo del
                cuestionario (cuántas preguntas, cuánto tarda) va acá abajo. */}
            {content.orientadoA && (
              <p className="font-body text-white/40 text-sm leading-relaxed mb-8 max-w-xl mx-auto">
                {content.intro}
              </p>
            )}

            <Button
              onClick={() => setPhase('datos')}
              className="bg-gold text-white hover:bg-gold/90 border-0 rounded-full px-8 h-12 font-body font-semibold text-sm gap-2"
            >
              Comenzar <ArrowRight size={16} />
            </Button>
          </motion.div>
        )}

        {/* ── DATOS DEL EMPRENDIMIENTO ── */}
        {phase === 'datos' && content && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h2 className="font-display font-bold text-white text-2xl mb-8">{content.orgFieldsTitle ?? 'Sobre tu emprendimiento'}</h2>
            <div className="flex flex-col gap-6">
              {content.orgFields.map((f) => (
                <div key={f.key} className="flex flex-col gap-1">
                  <label className="font-body text-[11px] text-white/40 tracking-widest uppercase">{f.label}</label>
                  {f.options?.length ? (
                    // `appearance-none` saca la flecha del sistema, así que la
                    // ponemos nosotros: sin ella el campo parece de escritura.
                    // Mientras no hay elección, el texto va tenue como los
                    // placeholders de los demás campos.
                    <div className="relative">
                      <select
                        value={org[f.key] ?? ''}
                        onChange={(e) => setOrg({ ...org, [f.key]: e.target.value })}
                        className={`${inputClass} w-full cursor-pointer appearance-none pr-8 ${
                          org[f.key] ? 'text-white' : 'text-white/25'
                        }`}
                      >
                        <option value="" disabled className="bg-navy-deep text-white/50">
                          {f.placeholder}
                        </option>
                        {f.options.map((o) => (
                          <option key={o} value={o} className="bg-navy-deep text-white">
                            {o}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        size={16}
                        aria-hidden="true"
                        className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-gold"
                      />
                    </div>
                  ) : (
                    <Input
                      value={org[f.key] ?? ''}
                      onChange={(e) => setOrg({ ...org, [f.key]: e.target.value })}
                      placeholder={f.placeholder}
                      maxLength={120}
                      className={inputClass}
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-between mt-10">
              <Button variant="ghost" onClick={() => setPhase('intro')} className="text-white/60 hover:text-gold hover:bg-transparent gap-2">
                <ArrowLeft size={16} /> Atrás
              </Button>
              <Button
                onClick={() => { setPilarStep(0); setPhase('quiz') }}
                disabled={!orgComplete}
                className="bg-gold text-white hover:bg-gold/90 border-0 rounded-full px-7 h-11 font-body font-semibold text-sm gap-2 disabled:opacity-40"
              >
                Siguiente <ArrowRight size={16} />
              </Button>
            </div>
          </motion.div>
        )}

        {/* ── CUESTIONARIO (por pilar) ── */}
        {phase === 'quiz' && currentPilar && (
          <AnimatePresence mode="wait">
            <motion.div key={pilarStep} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }}>
              <div className="flex items-center justify-between mb-2">
                <p className="font-body font-semibold text-gold tracking-[0.2em] text-[11px] uppercase">
                  Pilar {pilarStep + 1} de {pilares.length}
                </p>
                <p className="font-body text-white/40 text-xs">{currentPilar.name}</p>
              </div>
              {/* Barra de progreso */}
              <div className="h-1 bg-white/10 rounded-full mb-8 overflow-hidden">
                <div className="h-full bg-gold transition-all duration-500" style={{ width: `${((pilarStep + 1) / pilares.length) * 100}%` }} />
              </div>

              <h2 className="font-display font-bold text-white text-2xl mb-2">{currentPilar.name}</h2>
              <p className="font-body text-white/45 text-xs mb-8">
                1 = Totalmente en desacuerdo · 5 = Totalmente de acuerdo
              </p>

              <div className="flex flex-col gap-7">
                {currentPilar.questions.map((q) => (
                  <div key={q.id}>
                    <p className="font-body text-white/80 text-[15px] leading-relaxed mb-3">
                      <span className="text-gold font-semibold">{q.id}.</span> {q.text}
                    </p>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setAnswers({ ...answers, [q.id]: v })}
                          className={`w-11 h-11 rounded-full border font-body text-sm transition-all duration-150 ${
                            answers[q.id] === v
                              ? 'bg-gold border-gold text-white font-semibold'
                              : 'border-white/20 text-white/60 hover:border-gold hover:text-gold'
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-between mt-10">
                <Button
                  variant="ghost"
                  onClick={() => (pilarStep === 0 ? setPhase('datos') : setPilarStep(pilarStep - 1))}
                  className="text-white/60 hover:text-gold hover:bg-transparent gap-2"
                >
                  <ArrowLeft size={16} /> Atrás
                </Button>
                <Button
                  onClick={() =>
                    pilarStep === pilares.length - 1
                      ? setPhase(hayExtras ? 'extras' : 'contacto')
                      : setPilarStep(pilarStep + 1)
                  }
                  disabled={!pilarComplete}
                  className="bg-gold text-white hover:bg-gold/90 border-0 rounded-full px-7 h-11 font-body font-semibold text-sm gap-2 disabled:opacity-40"
                >
                  {pilarStep === pilares.length - 1 ? 'Casi listo' : 'Siguiente'} <ArrowRight size={16} />
                </Button>
              </div>
            </motion.div>
          </AnimatePresence>
        )}

        {/* ── CUÁNTO CAMBIÓ + TEXTO LIBRE ── */}
        {phase === 'extras' && content && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            {/*
              Las retrospectivas van primero porque siguen el hilo de los
              pilares que la persona acaba de responder; el texto libre
              después, que es donde se suelta.
            */}
            {retroPreguntas.length > 0 && (
              <div className="mb-14">
                <h2 className="font-display font-bold text-white text-2xl mb-2">
                  ¿Cuánto cambió?
                </h2>
                {content.seguimiento?.intro && (
                  <p className="font-body text-white/55 text-sm leading-relaxed mb-8">
                    {content.seguimiento.intro}
                  </p>
                )}

                <div className="flex flex-col gap-8">
                  {retroPreguntas.map((r) => (
                    <div key={r.pilarKey}>
                      <p className="font-body text-white/85 text-[15px] leading-relaxed mb-4">
                        {r.texto}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {escalaRetro.map((e) => {
                          const elegido = retros[r.pilarKey] === e.value
                          return (
                            <button
                              key={e.value}
                              type="button"
                              onClick={() =>
                                setRetros((x) => ({ ...x, [r.pilarKey]: e.value }))
                              }
                              aria-pressed={elegido}
                              className={`rounded-full border px-4 h-10 font-body text-xs transition-colors duration-150 ${
                                elegido
                                  ? 'border-gold bg-gold text-white font-semibold'
                                  : 'border-white/15 text-white/60 hover:border-gold/50 hover:text-white'
                              }`}
                            >
                              {e.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {preguntasAbiertas.length > 0 && (
              <div>
                <h2 className="font-display font-bold text-white text-2xl mb-6">
                  Para cerrar
                </h2>
                <div className="flex flex-col gap-8">
                  {preguntasAbiertas.map((q) => (
                    <label key={q.key} className="flex flex-col gap-2">
                      <span className="font-body text-white/85 text-[15px] leading-relaxed">
                        {q.texto}
                        {!q.obligatoria && (
                          <span className="text-white/35 text-sm"> (opcional)</span>
                        )}
                      </span>
                      {q.ayuda && (
                        <span className="font-body text-white/40 text-xs">{q.ayuda}</span>
                      )}
                      <textarea
                        value={abiertas[q.key] ?? ''}
                        onChange={(e) =>
                          setAbiertas((x) => ({ ...x, [q.key]: e.target.value }))
                        }
                        rows={4}
                        maxLength={4000}
                        className="w-full bg-white/4 border border-white/12 rounded-xl px-4 py-3 text-white font-body text-sm leading-relaxed focus:outline-none focus:border-gold transition-colors duration-200 resize-y"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-between mt-12">
              <Button
                variant="ghost"
                onClick={() => setPhase('quiz')}
                className="text-white/60 hover:text-gold hover:bg-transparent gap-2"
              >
                <ArrowLeft size={16} /> Atrás
              </Button>
              <Button
                onClick={() => setPhase('contacto')}
                disabled={!extrasCompleto}
                className="bg-gold text-white hover:bg-gold/90 border-0 rounded-full px-7 h-11 font-body font-semibold text-sm gap-2 disabled:opacity-40"
              >
                Casi listo <ArrowRight size={16} />
              </Button>
            </div>
          </motion.div>
        )}

        {/* ── NORTE + CONTACTO ── */}
        {phase === 'contacto' && content && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div id="paso-norte" className="scroll-mt-24">
              <h2 className="font-display font-bold text-white text-2xl mb-2">{content.norte.question}</h2>
              <p
                className={`font-body text-sm mb-6 transition-colors duration-200 ${
                  intento && !norte ? 'text-gold' : 'text-white/40'
                }`}
              >
                Elegí una de las dos opciones.
              </p>
              <div className="flex flex-col gap-3 mb-10">
                {content.norte.options.map((o) => (
                  <button
                    key={o.key}
                    type="button"
                    onClick={() => setNorte(o.key)}
                    className={`text-left rounded-xl border px-5 py-4 font-body text-sm leading-relaxed transition-all duration-150 ${
                      norte === o.key
                        ? 'border-gold bg-gold/10 text-white'
                        : intento && !norte
                          ? 'border-gold/45 text-white/75 hover:border-gold'
                          : 'border-white/15 text-white/65 hover:border-gold/50'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>

            <h3 id="paso-contacto" className="font-display font-bold text-white text-xl mb-6 scroll-mt-24">
              ¿A dónde te enviamos la devolución?
            </h3>
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-1">
                <label className="font-body text-[11px] text-white/40 tracking-widest uppercase">Nombre y apellido</label>
                <Input value={contacto.nombreContacto} onChange={(e) => setContacto({ ...contacto, nombreContacto: e.target.value })} placeholder="María González" maxLength={80} className={inputClass} />
              </div>
              <div className="flex flex-col gap-1">
                <label className="font-body text-[11px] text-white/40 tracking-widest uppercase">Email</label>
                <Input type="email" value={contacto.email} onChange={(e) => setContacto({ ...contacto, email: e.target.value })} placeholder="maria@empresa.com" maxLength={120} className={inputClass} />
              </div>
              <div className="flex flex-col gap-1">
                <label className="font-body text-[11px] text-white/40 tracking-widest uppercase">Teléfono (opcional)</label>
                <Input value={contacto.telefono} onChange={(e) => setContacto({ ...contacto, telefono: e.target.value })} placeholder="+54 11 5555 5555" maxLength={40} className={inputClass} />
              </div>
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 accent-gold w-4 h-4" />
                <span className="font-body text-white/55 text-sm leading-relaxed">
                  Acepto que X-Ray use mis datos de contacto para enviarme la devolución y comunicarse conmigo.
                </span>
              </label>
            </div>

            {error && <p className="font-body text-rose-300 text-sm mt-6">{error}</p>}

            {/* Lo que falta, dicho en voz alta: sin esto el botón apagado no
                explica nada y parece que el sitio no anda. */}
            {intento && faltantes.length > 0 && (
              <p role="alert" className="font-body text-gold/80 text-sm mt-8 text-right">
                {faltantes.length === 1 ? 'Falta ' : 'Faltan '}
                {faltantes.length === 1
                  ? faltantes[0]
                  : `${faltantes.slice(0, -1).join(', ')} y ${faltantes.at(-1)}`}
                .
              </p>
            )}

            <div className={`flex justify-between ${intento && faltantes.length > 0 ? 'mt-3' : 'mt-10'}`}>
              <Button variant="ghost" onClick={() => setPhase(hayExtras ? 'extras' : 'quiz')} className="text-white/60 hover:text-gold hover:bg-transparent gap-2">
                <ArrowLeft size={16} /> Atrás
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={busy}
                aria-disabled={!contactoComplete}
                className="bg-gold text-white hover:bg-gold/90 border-0 rounded-full px-8 h-12 font-body font-semibold text-sm gap-2 disabled:opacity-40"
              >
                {busy ? <><Loader2 className="animate-spin" size={16} /> Calculando…</> : <>Ver mi resultado <ArrowRight size={16} /></>}
              </Button>
            </div>
          </motion.div>
        )}

        {/* ── RESULTADO ── */}
        {phase === 'result' && result && (
          <ResultadoStressTest
            result={result}
            nombreEmprendimiento={org.nombreEmprendimiento}
          />
        )}
      </div>
    </main>
  )
}
