// Cliente del panel de administración.
const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'
const CLAVE_TOKEN = 'xray_admin_token'

export function getToken() {
  try {
    return localStorage.getItem(CLAVE_TOKEN)
  } catch {
    // Modo privado o almacenamiento bloqueado: la sesión dura lo que la pestaña.
    return null
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(CLAVE_TOKEN, token)
    else localStorage.removeItem(CLAVE_TOKEN)
  } catch {
    /* sin almacenamiento, el token vive sólo en memoria del módulo */
  }
}

/** Se dispara cuando el backend rechaza el token, para volver al login. */
const oyentesSesion = new Set()
export function onSesionVencida(fn) {
  oyentesSesion.add(fn)
  return () => oyentesSesion.delete(fn)
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * ¿Vale la pena reintentar?
 *
 * El backend corre sin instancias siempre encendidas: el primer pedido tras un
 * rato de inactividad espera a que arranque el contenedor y a veces el
 * navegador corta antes con "Failed to fetch". Se reintenta eso y los errores
 * del balanceador, nunca una respuesta legítima como un 400 o un 404.
 */
function vaDeNuevo(error, res) {
  if (res) return [502, 503, 504].includes(res.status)
  return error instanceof TypeError
}

async function request(path, { method = 'GET', body, raw = false } = {}, intento = 0) {
  const token = getToken()
  let res
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })
  } catch (e) {
    // Sólo las lecturas se reintentan solas: repetir un guardado que quizá
    // llegó podría duplicarlo.
    if (intento < 2 && vaDeNuevo(e) && method === 'GET') {
      await esperar(1200 * (intento + 1))
      return request(path, { method, body, raw }, intento + 1)
    }
    throw new Error(
      'No pudimos conectarnos con el servidor. Probá de nuevo en unos segundos.',
    )
  }

  if (!res.ok && intento < 2 && vaDeNuevo(null, res)) {
    await esperar(1200 * (intento + 1))
    return request(path, { method, body, raw }, intento + 1)
  }

  if (res.status === 401) {
    setToken(null)
    oyentesSesion.forEach((fn) => fn())
    throw new Error('Tu sesión venció. Volvé a entrar.')
  }
  if (!res.ok) {
    let detalle
    try {
      detalle = (await res.json())?.message
    } catch {
      detalle = res.statusText
    }
    const mensaje = Array.isArray(detalle) ? detalle.join(', ') : detalle
    throw new Error(mensaje || 'Error de comunicación con el servidor')
  }
  return raw ? res : res.json()
}

/**
 * Guarda la respuesta como archivo.
 *
 * El backend puede mandar su propio nombre en `Content-Disposition`, pero el
 * navegador no lo expone salvo que el servidor lo publique en CORS, así que se
 * usa el que viene de ahí cuando está disponible y el de respaldo si no.
 */
async function bajarArchivo(res, nombreRespaldo) {
  const cabecera = res.headers.get('Content-Disposition') ?? ''
  const nombre = /filename="([^"]+)"/.exec(cabecera)?.[1] ?? nombreRespaldo
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export const adminApi = {
  async login(email, password) {
    const data = await request('/admin/login', {
      method: 'POST',
      body: { email, password },
    })
    setToken(data.accessToken)
    return data
  },

  logout() {
    setToken(null)
  },

  // ── Cuestionarios ──
  assessments: () => request('/admin/assessments'),
  assessment: (key) => request(`/admin/assessments/${key}`),
  guardarAssessment: (key, definition) =>
    request(`/admin/assessments/${key}`, { method: 'PUT', body: definition }),

  /** Crea uno nuevo; con `copiarDe` replica el contenido de otro. */
  crearAssessment: (title, copiarDe) =>
    request('/admin/assessments', {
      method: 'POST',
      body: copiarDe ? { title, copiarDe } : { title },
    }),

  publicarAssessment: (key, activo) =>
    request(`/admin/assessments/${key}/estado`, { method: 'PATCH', body: { activo } }),

  eliminarAssessment: (key) =>
    request(`/admin/assessments/${key}`, { method: 'DELETE' }),

  reordenarAssessments: (keys) =>
    request('/admin/assessments/orden', { method: 'PUT', body: { keys } }),

  // ── Resultados ──
  submission: (id) => request(`/admin/submissions/${id}`),

  /** Planilla de una sola persona, con el enunciado de cada afirmación. */
  async descargarCsvSubmission(id) {
    const res = await request(`/admin/submissions/${id}/export.csv`, { raw: true })
    await bajarArchivo(res, `xray-resultado-${id.slice(0, 8)}.csv`)
  },

  submissions: (filtros = {}) => {
    const qs = new URLSearchParams(
      Object.entries(filtros).filter(([, v]) => v !== '' && v != null),
    ).toString()
    return request(`/admin/submissions${qs ? `?${qs}` : ''}`)
  },

  // ── Evaluaciones 360° ──
  rondas360: (filtros = {}) => {
    const qs = new URLSearchParams(
      Object.entries(filtros).filter(([, v]) => v !== '' && v != null),
    ).toString()
    return request(`/admin/evaluaciones-360${qs ? `?${qs}` : ''}`)
  },

  /** El id es el de la autoevaluación: hay una sola ronda por cada una. */
  ronda360: (submissionId) => request(`/admin/evaluaciones-360/${submissionId}`),

  /** Cómo está configurado el 360° en cada cuestionario. */
  configuracion360: () => request('/admin/evaluaciones-360/configuracion'),

  /** A quiénes se puede evaluar: ya se autoevaluaron y no tienen ronda. */
  candidatos360: (q) =>
    request(`/admin/evaluaciones-360/candidatos${q ? `?q=${encodeURIComponent(q)}` : ''}`),

  /** Arma la ronda desde el panel, en lugar de esperar a la persona evaluada. */
  iniciar360: (submissionId, evaluadores) =>
    request('/admin/evaluaciones-360', {
      method: 'POST',
      body: { submissionId, evaluadores },
    }),

  /** El formulario y el correo que recibe un evaluador, con datos de ejemplo. */
  vistaPrevia360: (key) => request(`/admin/assessments/${key}/vista-previa-360`),

  /** Descarga el CSV respetando los filtros de la pantalla. */
  async descargarCsv(filtros = {}) {
    const qs = new URLSearchParams(
      Object.entries(filtros).filter(([, v]) => v !== '' && v != null),
    ).toString()
    const res = await request(`/admin/submissions/export.csv${qs ? `?${qs}` : ''}`, {
      raw: true,
    })
    await bajarArchivo(res, `xray-resultados-${new Date().toISOString().slice(0, 10)}.csv`)
  },
}
