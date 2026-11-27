// Cliente del Stress Test (Fase 2). La URL base se toma de VITE_API_URL.
const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'

/**
 * Espera `ms` milisegundos. Para el reintento del arranque en frío.
 */
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * ¿Vale la pena reintentar este pedido?
 *
 * El backend corre sin instancias siempre encendidas: cuando pasa un rato sin
 * tráfico, el primer pedido tiene que esperar a que el contenedor arranque y a
 * veces el navegador corta antes con "Failed to fetch". El segundo intento
 * entra con el servidor ya caliente y anda.
 *
 * Sólo se reintenta lo que puede ser eso: un fallo de red sin respuesta, o un
 * 502/503/504 del balanceador. Un 400 o un 404 son respuestas legítimas y
 * reintentarlas sólo haría esperar de más.
 */
function vaDeNuevo(error, res) {
  if (res) return [502, 503, 504].includes(res.status)
  return error instanceof TypeError
}

async function request(path, options = {}, intento = 0) {
  let res
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
  } catch (e) {
    // Un POST no se reintenta a ciegas: el pedido puede haber llegado y
    // haberse cortado la respuesta, y repetirlo duplicaría el envío.
    if (intento < 2 && vaDeNuevo(e) && (options.method ?? 'GET') === 'GET') {
      await esperar(1200 * (intento + 1))
      return request(path, options, intento + 1)
    }
    throw new Error(
      'No pudimos conectarnos con el servidor. Probá de nuevo en unos segundos.',
    )
  }

  if (!res.ok && intento < 2 && vaDeNuevo(null, res)) {
    await esperar(1200 * (intento + 1))
    return request(path, options, intento + 1)
  }

  if (!res.ok) {
    let detail
    try {
      detail = (await res.json())?.message
    } catch {
      detail = res.statusText
    }
    const message = Array.isArray(detail) ? detail.join(', ') : detail
    throw new Error(message || 'Error de comunicación con el servidor')
  }
  return res.json()
}

// Las rutas sin key responden el cuestionario por defecto (emprendimiento).
const base = (key) => (key ? `/stress-test/${key}` : '/stress-test')

export const stressTestApi = {
  // Cuestionarios disponibles.
  list: () => request('/stress-test'),
  content: (key, seguimiento = false) =>
    request(`${base(key)}/content${seguimiento ? '?seguimiento=1' : ''}`),
  submit: (payload, key) =>
    request(`${base(key)}/submit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  // Informe ya enviado, para el enlace permanente que va en el correo.
  submission: (id) => request(`/stress-test/submission/${id}`),

  // ── Evaluación 360° ──
  estado360: (submissionId) => request(`/evaluacion-360/${submissionId}`),
  invitar360: (submissionId, evaluadores) =>
    request(`/evaluacion-360/${submissionId}/invitar`, {
      method: 'POST',
      body: JSON.stringify({ evaluadores }),
    }),
  comparativo360: (submissionId) =>
    request(`/evaluacion-360/${submissionId}/comparativo`),

  // Lo que abre quien fue invitado a evaluar, con el token de su enlace.
  evaluacion: (token) => request(`/evaluacion/${token}`),
  responderEvaluacion: (token, answers) =>
    request(`/evaluacion/${token}`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),
}
