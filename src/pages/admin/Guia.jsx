import { useCallback, useEffect, useRef } from 'react'
import { driver } from 'driver.js'
import 'driver.js/dist/driver.css'
import { HelpCircle } from 'lucide-react'

/**
 * Guía paso a paso del panel.
 *
 * Se entregó un manual en PDF y aun así el panel se usaba a ciegas: leer no
 * alcanzaba, hacía falta que la explicación estuviera **sobre** el botón del
 * que habla. Cada pantalla tiene su recorrido, que arranca solo la primera vez
 * y después queda a mano en el botón "Guía paso a paso".
 *
 * Los textos explican el mecanismo —sobre todo el del puntaje, que se recalcula
 * solo y deja las bandas descolocadas—, no dónde está cada cosa.
 *
 * Los pasos apuntan a los elementos por `data-guia`. Si alguno no está en
 * pantalla (una sección plegada, un listado vacío) se saltea en lugar de
 * cortar el recorrido.
 */

const CLAVE = 'xray_guia_vista'

const RECORRIDOS = {
  cuestionarios: [
    {
      titulo: 'Los cuestionarios',
      texto:
        'Acá están todas las autoevaluaciones. Desde esta pantalla las creás, las editás, ' +
        'las publicás en el sitio y las escondés. Te muestro cada cosa en veinte segundos.',
    },
    {
      en: '[data-guia="crear"]',
      titulo: 'Crear uno nuevo',
      texto:
        'Podés empezar de una plantilla vacía o copiar uno que ya exista. Copiar trae los ' +
        'pilares, las afirmaciones, las bandas y todos los textos: sólo cambiás lo que haga ' +
        'falta. Es mucho más rápido que escribirlo de cero.',
    },
    {
      en: '[data-guia="fila"]',
      titulo: 'Cada cuestionario',
      texto:
        'Debajo del nombre ves cuántos pilares tiene, cuántas afirmaciones y entre qué ' +
        'puntajes se mueve. Si dice "escondido", existe acá pero no se ofrece en el sitio.',
    },
    {
      en: '[data-guia="publicar"]',
      titulo: 'Publicar o esconder',
      texto:
        'El ojito lo saca o lo pone en el sitio. Un cuestionario nuevo nace escondido para ' +
        'que puedas escribirlo tranquila. Esconder uno que ya usaron no borra nada: los ' +
        'resultados se siguen viendo y los informes que la gente recibió siguen abriéndose.',
    },
    {
      en: '[data-guia="duplicar"]',
      titulo: 'Duplicar',
      texto:
        'Hace una copia idéntica para que la modifiques sin tocar la original. Sirve para ' +
        'probar cambios grandes antes de aplicarlos.',
    },
    {
      en: '[data-guia="eliminar"]',
      titulo: 'Eliminar',
      texto:
        'Sólo se puede borrar un cuestionario que nadie respondió. Si ya tiene resultados ' +
        'guardados el sistema no te deja: sin la definición no habría forma de saber qué ' +
        'preguntaba. En ese caso, escondelo.',
    },
    {
      en: '[data-guia="orden"]',
      titulo: 'El orden',
      texto: 'Las flechas cambian el orden en que aparecen acá y en el sitio.',
    },
  ],

  editor: [
    {
      en: '[data-guia="resumen"]',
      titulo: 'Leé esto antes de agregar o quitar',
      texto:
        'Cada afirmación vale de 1 a 5. El puntaje de un pilar es la suma de sus ' +
        'afirmaciones, y el total la suma de todos los pilares. Por eso el máximo no es fijo: ' +
        'sale de cuántas afirmaciones tenga. Acá arriba ves siempre entre qué números se mueve.',
    },
    {
      en: '[data-guia="seccion-textos"]',
      titulo: 'Título y presentación',
      texto: 'El nombre del cuestionario y lo que se lee en la pantalla inicial.',
    },
    {
      en: '[data-guia="seccion-publica"]',
      titulo: 'Cómo se presenta en el sitio',
      texto:
        'A quién está dirigido, qué revisa y qué se lleva quien lo responde. Es lo que se lee ' +
        'en la página de Servicios antes de entrar.',
    },
    {
      en: '[data-guia="seccion-previos"]',
      titulo: 'Los datos que se piden antes',
      texto:
        'Organización, sector, antigüedad… y los que quieras agregar. Acá es donde sumás, ' +
        'por ejemplo, un rango etario: agregás el campo, lo convertís en lista y le ponés las ' +
        'opciones. Después aparece como columna propia en el Excel de resultados.',
    },
    {
      en: '[data-guia="seccion-norte"]',
      titulo: 'La pregunta del norte',
      texto:
        'Es la única que no puntúa: define el cierre de la devolución según lo que la persona ' +
        'elija.',
    },
    {
      en: '[data-guia="pilares"]',
      titulo: 'Los pilares y sus afirmaciones',
      texto:
        'Tocá uno para abrirlo. Adentro editás las afirmaciones y la devolución según el ' +
        'puntaje. Ojo acá: si agregás o quitás una afirmación cambia todo el rango. Con 25 el ' +
        'total va de 25 a 125; con 30 pasa a ir de 30 a 150, y hay que reescribir los cortes.',
    },
    {
      en: '[data-guia="global"]',
      titulo: 'El resultado general',
      texto:
        'Los cuatro niveles que puede alcanzar una persona. Entre todos tienen que cubrir ' +
        'todo el rango, sin dejar ningún puntaje suelto: si queda un hueco, alguien puede ' +
        'sacar justo ese número y quedarse sin devolución. El sistema no te deja guardar ' +
        'hasta que esté cubierto, y te dice exactamente qué puntajes faltan.',
    },
    {
      en: '[data-guia="seccion-360"]',
      titulo: 'La evaluación 360°',
      texto:
        'Acá decidís si al terminar se puede invitar al equipo a evaluar a esa persona, cuántos ' +
        'días tienen para responder y a qué correo llega el informe. También podés separar a ' +
        'los evaluadores en grupos —su jefatura, sus pares, su equipo— y ver qué piensa cada ' +
        'uno por separado. Ojo con el mínimo de cada grupo: con una sola respuesta el promedio ' +
        'del grupo es esa respuesta, y quien la dio queda expuesto.',
    },
    {
      en: '[data-guia="seccion-foco"]',
      titulo: 'El pilar que se propone trabajar',
      texto:
        'El informe señala el pilar más bajo con una etiqueta. Acá cambiás cómo se llama, y ' +
        'qué dice cuando a la persona le fue bien en todo: ahí no corresponde hablar de una ' +
        'carencia. También definís qué pilar gana si dos empatan en el puntaje más bajo.',
    },
    {
      en: '[data-guia="seccion-cierre"]',
      titulo: 'El cierre del informe',
      texto:
        'Lo último que lee la persona, con el botón para agendar una conversación. El texto ' +
        'se arma solo: el tono lo da el resultado que sacó y el tema el pilar más bajo, así ' +
        'que le llega dirigido a ella y no genérico. Sin el enlace de la agenda cargado, el ' +
        'cierre no se muestra.',
    },
    {
      en: '[data-guia="seccion-seguimiento"]',
      titulo: 'La segunda medición',
      texto:
        'Para cuando la misma persona vuelve a medirse después del acompañamiento. Se le ' +
        'suma una pregunta por pilar sobre cuánto cambió, y las preguntas abiertas pasan a ' +
        'ser otras. Sirve porque quien ya trabajó sobre su resultado se vuelve más exigente ' +
        'consigo mismo: el puntaje puede no subir aunque haya mejorado, y esto igual lo ' +
        'muestra. Se accede con un enlace aparte que mandás vos.',
    },
    {
      en: '[data-guia="guardar"]',
      titulo: 'Guardar',
      texto:
        'Hasta que no toques este botón no cambia nada en el sitio. Si algo quedó mal, el ' +
        'error aparece acá mismo y te explica qué corregir. Y tené en cuenta que los ' +
        'resultados viejos no se recalculan: quien ya respondió conserva el puntaje que sacó ' +
        'con las preguntas de ese momento.',
    },
  ],

  resultados: [
    {
      titulo: 'Los resultados',
      texto: 'Cada persona que completó una autoevaluación, con sus datos y su puntaje.',
    },
    {
      en: '[data-guia="filtros"]',
      titulo: 'Filtrar',
      texto: 'Por cuestionario y por fecha.',
    },
    {
      en: '[data-guia="exportar"]',
      titulo: 'Exportar a Excel',
      texto:
        'Baja exactamente lo que estés viendo: si filtraste, el archivo sale filtrado. Trae ' +
        'una fila por persona con sus datos, su puntaje y el de cada pilar.',
    },
    {
      en: '[data-guia="fila"]',
      titulo: 'La ficha de cada persona',
      texto:
        'Tocá cualquier fila. Adentro vas a ver sus datos, la devolución completa que ' +
        'recibió y, abajo de todo, qué contestó en cada afirmación, con el enunciado al lado. ' +
        'No hace falta buscar las preguntas por otro lado.',
    },
  ],

  ficha: [
    {
      en: '[data-guia="excel-individual"]',
      titulo: 'Su Excel',
      texto:
        'Un archivo con todo lo de esta persona: sus datos, su puntaje por pilar y cada ' +
        'afirmación con lo que respondió. Es el que le podés mandar o archivar.',
    },
    {
      en: '[data-guia="ver-informe"]',
      titulo: 'El informe que recibió',
      texto:
        'Abre exactamente lo que esta persona vio y le llegó por correo. Sirve para ' +
        'conversarlo con ella sin pedirle que lo reenvíe.',
    },
    {
      en: '[data-guia="respuestas"]',
      titulo: 'Qué contestó',
      texto:
        'Cada afirmación con el número que eligió. Las que dicen "inversa" están redactadas ' +
        'al revés a propósito, para que no se conteste en piloto automático: en esas, un 1 ' +
        'suma 5 puntos.',
    },
  ],

  evaluaciones360: [
    {
      titulo: 'Las evaluaciones 360°',
      texto:
        'Cuando alguien termina su autoevaluación puede invitar a personas que trabajan con ' +
        'ella a responder las mismas preguntas sobre su gestión. Acá seguís esas rondas.',
    },
    {
      en: '[data-guia="filtros"]',
      titulo: 'Filtrar',
      texto:
        'Por cuestionario y por estado. Una ronda está abierta mientras falte alguien por ' +
        'responder, y se cierra cuando contesta el último o a los siete días.',
    },
    {
      en: '[data-guia="tabla"]',
      titulo: 'El avance',
      texto:
        'Quién invitó, cuántos respondieron y cuánto falta para que venza. Tocá una ronda ' +
        'para ver el comparativo: la mirada propia contra la del equipo, pilar por pilar. ' +
        'Las respuestas son anónimas, siempre se muestra el promedio y nunca quién dijo qué.',
    },
  ],
}

/** Estilo del panel aplicado a las ventanitas de la guía. */
const ESTILOS = `
.driver-popover.xray-guia {
  background: #16233c;
  border: 1px solid rgba(200, 160, 74, 0.35);
  border-radius: 14px;
  max-width: 380px;
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.5);
}
.driver-popover.xray-guia .driver-popover-title {
  font-family: Georgia, "Times New Roman", serif;
  font-size: 17px;
  font-weight: 700;
  color: #fff;
}
.driver-popover.xray-guia .driver-popover-description {
  color: rgba(255, 255, 255, 0.68);
  font-size: 13px;
  line-height: 1.6;
}
.driver-popover.xray-guia .driver-popover-progress-text {
  color: rgba(255, 255, 255, 0.35);
  font-size: 11px;
}
.driver-popover.xray-guia .driver-popover-navigation-btns button {
  background: rgba(255, 255, 255, 0.07);
  color: rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 999px;
  padding: 6px 15px;
  font-size: 12px;
  text-shadow: none;
}
.driver-popover.xray-guia .driver-popover-navigation-btns button:hover {
  background: rgba(255, 255, 255, 0.13);
  color: #fff;
}
.driver-popover.xray-guia .driver-popover-next-btn {
  background: #c8a04a !important;
  color: #fff !important;
  border-color: transparent !important;
  font-weight: 600;
}
.driver-popover.xray-guia .driver-popover-close-btn { color: rgba(255,255,255,0.45); }
.driver-popover.xray-guia .driver-popover-arrow-side-top { border-top-color: #16233c; }
.driver-popover.xray-guia .driver-popover-arrow-side-bottom { border-bottom-color: #16233c; }
.driver-popover.xray-guia .driver-popover-arrow-side-left { border-left-color: #16233c; }
.driver-popover.xray-guia .driver-popover-arrow-side-right { border-right-color: #16233c; }
`

export default function Guia({ tema, listo = true }) {
  const pasos = RECORRIDOS[tema]
  const yaArranco = useRef(false)

  const arrancar = useCallback(() => {
    if (!pasos) return

    // Un paso cuyo elemento no está en pantalla se saltea: una sección plegada
    // o un listado vacío no deberían cortar el recorrido.
    const visibles = pasos.filter((p) => !p.en || document.querySelector(p.en))
    if (visibles.length === 0) return

    driver({
      showProgress: true,
      progressText: 'Paso {{current}} de {{total}}',
      nextBtnText: 'Siguiente',
      prevBtnText: 'Atrás',
      doneBtnText: 'Listo',
      popoverClass: 'xray-guia',
      overlayColor: '#060d1b',
      overlayOpacity: 0.72,
      steps: visibles.map((p) => ({
        element: p.en,
        popover: { title: p.titulo, description: p.texto },
      })),
    }).drive()
  }, [pasos])

  // Arranca sola la primera vez en cada pantalla, una vez que hay algo que señalar.
  useEffect(() => {
    if (!pasos || !listo || yaArranco.current) return
    let vista = false
    try {
      vista = localStorage.getItem(`${CLAVE}:${tema}`) === '1'
    } catch {
      // Sin almacenamiento, no se muestra sola: mejor eso que repetirla en
      // cada visita.
      vista = true
    }
    if (vista) return
    yaArranco.current = true
    try {
      localStorage.setItem(`${CLAVE}:${tema}`, '1')
    } catch {
      /* no se puede recordar; el botón sigue estando */
    }
    // Un respiro para que terminen de pintarse las filas que la guía señala.
    const id = setTimeout(arrancar, 600)
    return () => clearTimeout(id)
  }, [pasos, listo, tema, arrancar])

  if (!pasos) return null

  return (
    <>
      <style>{ESTILOS}</style>
      <button
        type="button"
        onClick={arrancar}
        className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/25 bg-sky-400/5 px-4 h-9 font-body text-xs text-sky-200/85 hover:bg-sky-400/10 hover:border-sky-400/45 transition-colors"
      >
        <HelpCircle size={14} /> Guía paso a paso
      </button>
    </>
  )
}
