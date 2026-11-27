import { motion } from 'framer-motion'
import { CalendarCheck, Dumbbell, MessageCircle, Printer } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import PilarRadar from '@/components/PilarRadar'

const WHATSAPP = 'https://wa.me/5491176766932'

/**
 * Color del semáforo de un pilar.
 *
 * El índice es el `nivel` que calcula el servidor (0 = la banda más alta), no
 * el puntaje: antes los cortes estaban fijos en 21/16/11, que sólo servía
 * mientras todos los pilares tenían cinco afirmaciones. Desde que se pueden
 * editar, un pilar puede ir de 3 a 15 y esos cortes lo pintaban siempre rojo.
 *
 * Los mismos cuatro colores están en `stress-test/colores.ts` del backend,
 * que es lo que usan el PDF y los correos.
 */
const COLORES = [
  { bar: 'bg-emerald-500', text: 'text-emerald-400' }, // verde
  { bar: 'bg-yellow-400', text: 'text-yellow-300' }, // amarillo
  { bar: 'bg-orange-500', text: 'text-orange-400' }, // anaranjado
  { bar: 'bg-red-500', text: 'text-red-400' }, // rojo
]

export function bandColor(pilar) {
  // Informes viejos que todavía no traen `nivel`: se cae a la proporción.
  const nivel =
    pilar?.nivel ??
    (pilar?.max
      ? Math.min(3, Math.floor((1 - pilar.score / pilar.max) * 4))
      : 3)
  return COLORES[nivel] ?? COLORES[COLORES.length - 1]
}

/**
 * Devolución de una autoevaluación. La usan dos pantallas: el final del flujo
 * de `Autoevaluacion` y el enlace permanente `/autoevaluacion/resultado/:id`
 * que va en el correo, así el informe se ve igual en ambos lados.
 *
 * Sirve a cualquier cuestionario: los títulos salen del resultado, la
 * devolución por pilar puede ser un párrafo o una lista, y el cierre puede
 * venir del cruce entre el norte elegido y el nivel alcanzado.
 *
 * Al pie, el paso siguiente: hablar con X-Ray o entrenar en el Gimnasio de
 * Liderazgo. Antes había un "Hacerlo de nuevo" que invitaba a repetir el
 * cuestionario recién terminado, que no lleva a ninguna parte.
 */
export default function ResultadoStressTest({
  result,
  nombreEmprendimiento,
  fecha,
}) {
  const titulo = result.assessmentTitle ?? 'Stress Test de Robustez y Crecimiento'
  const corto = result.assessmentShortName ?? 'Stress Test'

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="print-area">
      {/* Encabezado que solo aparece al imprimir / guardar como PDF */}
      <div className="hidden print:block mb-8 pb-4 border-b border-black/15">
        <p className="font-display font-bold text-2xl print-navy">X<span className="print-gold">-</span>RAY</p>
        <p className="font-body text-[10px] tracking-[0.2em] uppercase print-gold mb-3">{titulo}</p>
        <p className="font-body text-xs print-muted">
          {nombreEmprendimiento} &middot; {(fecha ? new Date(fecha) : new Date()).toLocaleDateString('es-AR')}
        </p>
      </div>
      <p className="font-body font-semibold text-gold print-gold tracking-[0.2em] text-[11px] uppercase mb-4">Tu diagnóstico</p>

      {/* Foto global */}
      <div className="rounded-2xl border border-gold/30 bg-white/3 p-8 mb-10">
        <div className="flex items-baseline justify-between mb-3 flex-wrap gap-2">
          <h1 className="font-display font-bold text-white text-2xl lg:text-3xl">{result.global.title}</h1>
          <span className="font-display font-bold text-gold print-gold text-2xl">{result.total}<span className="text-white/40 text-lg font-body"> / {result.maxTotal}</span></span>
        </div>
        <p className="font-body font-semibold text-gold print-gold text-sm mb-3">{result.global.perfil}</p>
        <p className="font-body text-white/70 text-sm leading-relaxed">{result.global.text}</p>
      </div>

      {/* Lectura general (solo en los cuestionarios que la definen) */}
      {result.lecturaGeneral?.length > 0 && (
        <div className="mb-12">
          <h2 className="font-display font-bold text-white text-xl mb-5">Lectura general</h2>
          <div className="flex flex-col gap-3">
            {result.lecturaGeneral.map((p, i) => (
              <p key={i} className="font-body text-white/65 text-sm leading-relaxed">{p}</p>
            ))}
          </div>
        </div>
      )}

      {/* Semáforo de pilares */}
      <h2 className="font-display font-bold text-white text-xl mb-5">Semáforo de pilares</h2>
      <div className="mb-8">
        <PilarRadar pilares={result.pilares} />
      </div>
      <div className="flex flex-col gap-4 mb-12">
        {result.pilares.map((p) => {
          const c = bandColor(p)
          const max = p.max ?? 25
          return (
            <div key={p.key}>
              <div className="flex justify-between items-baseline mb-1.5 gap-3">
                <span className="font-body text-white/80 text-sm">
                  {p.name}
                  {/* El pilar más bajo se señala acá, que es donde se mira primero. */}
                  {p.esFoco && result.foco && (
                    <span className="ml-2 inline-block rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 font-body font-semibold text-gold text-[11px] align-middle">
                      {result.foco.etiqueta}
                    </span>
                  )}
                </span>
                {/* `etiqueta` viene del servidor ya escrita como corresponda
                    al cuestionario: "22 / 25" o "4,4 / 5,0". */}
                <span className={`font-body text-sm font-semibold text-right ${c.text}`}>
                  {p.etiqueta ?? `${p.score}/${max}`} · {p.bandTitle}
                </span>
              </div>
              <div className="h-2.5 bg-white/8 print-track rounded-full overflow-hidden">
                <div className={`h-full rounded-full print-keep ${c.bar} transition-all duration-700`} style={{ width: `${(p.score / max) * 100}%` }} />
              </div>
            </div>
          )
        })}
      </div>

      {/* Detalle por pilar: párrafo o lista, según el cuestionario */}
      <h2 className="font-display font-bold text-white text-xl mb-5">Lectura por pilar</h2>
      <div className="flex flex-col gap-5 mb-12">
        {result.pilares.map((p) => (
          <div key={p.key} className="rounded-xl border border-white/10 bg-white/3 p-6">
            <p className="font-body font-semibold text-white text-sm mb-2">{p.name} — <span className={bandColor(p).text}>{p.bandTitle}</span></p>
            {p.bandBullets?.length > 0 ? (
              <ul className="flex flex-col gap-2 mt-3">
                {p.bandBullets.map((b, i) => (
                  <li key={i} className="font-body text-white/65 text-sm leading-relaxed flex gap-2.5">
                    <span className={`${bandColor(p).text} shrink-0`} aria-hidden="true">•</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="font-body text-white/65 text-sm leading-relaxed">{p.bandText}</p>
            )}
          </div>
        ))}
      </div>

      {/* Llamada a la acción */}
      <div className="rounded-2xl border-l-4 border-gold bg-navy-mid/15 px-6 py-6 mb-10">
        <p className="font-body text-white/80 text-sm leading-relaxed mb-3">{result.global.closing}</p>
        {result.cruce ? (
          <>
            <p className="font-body font-semibold text-gold print-gold text-sm mb-2">{result.cruce.lectura}</p>
            <p className="font-body text-white/80 text-sm leading-relaxed mb-3">{result.cruce.diagnostico}</p>
            <p className="font-body text-white/80 text-sm leading-relaxed">
              <span className="font-semibold text-white">Primer paso: </span>
              {result.cruce.primerPaso}
            </p>
          </>
        ) : (
          <p className="font-body text-white/80 text-sm leading-relaxed">{result.norteClosing}</p>
        )}
      </div>

      {/*
        El cierre: por qué conviene conversarlo y con quién.

        El tono lo da el nivel alcanzado y el tema el pilar de foco, así que
        viene armado del servidor para esa persona. Si el cuestionario no tiene
        agenda configurada no se muestra nada acá y queda el botón de siempre.
      */}
      {result.cierre && (
        <div className="rounded-2xl border border-gold/30 bg-gold/5 px-6 py-7 mb-10 no-print">
          {result.cierre.porNivel && (
            <p className="font-body text-white/85 text-[15px] leading-relaxed mb-3">
              {result.cierre.porNivel}
            </p>
          )}
          {result.cierre.porFoco && (
            <p className="font-body text-white/85 text-[15px] leading-relaxed mb-3">
              {result.cierre.porFoco}
            </p>
          )}
          {result.cierre.pasoConcreto && (
            <p className="font-body text-white/70 text-sm leading-relaxed mb-6">
              {result.cierre.pasoConcreto}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-5">
            <Button
              asChild
              className="bg-gold text-white hover:bg-gold/90 border-0 rounded-full px-8 h-12 font-body font-semibold text-sm gap-2"
            >
              <a href={result.cierre.agendaUrl} target="_blank" rel="noopener noreferrer">
                {result.cierre.textoBoton} <CalendarCheck size={16} />
              </a>
            </Button>
            {result.cierre.enlaceSecundario && (
              <a
                href={result.cierre.enlaceSecundario.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-body text-white/55 text-sm underline underline-offset-4 hover:text-gold transition-colors"
              >
                {result.cierre.enlaceSecundario.texto}
              </a>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-4 no-print">
        {/* Sin agenda configurada, el contacto sigue siendo por WhatsApp. */}
        {!result.cierre && (
          <Button
            asChild
            className="bg-gold text-white hover:bg-gold/90 border-0 rounded-full px-8 h-12 font-body font-semibold text-sm gap-2"
          >
            <a
              href={`${WHATSAPP}?text=${encodeURIComponent(
                `Hola, hice el ${corto} y mi resultado fue "${result.global.title}". Quiero conversar los próximos pasos.`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Agendar una conversación <MessageCircle size={16} />
            </a>
          </Button>
        )}
        <Button
          variant="ghost"
          onClick={() => window.print()}
          className="text-white/60 hover:text-gold hover:bg-transparent gap-2"
        >
          <Printer size={15} /> Descargar mi informe
        </Button>
        <Button
          asChild
          variant="ghost"
          className="text-white/60 hover:text-gold hover:bg-transparent gap-2"
        >
          <Link to="/gimnasio-liderazgo">
            <Dumbbell size={15} /> Gimnasio de Liderazgo
          </Link>
        </Button>
      </div>
    </motion.div>
  )
}
