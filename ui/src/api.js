// Cliente HAL: la UI navega siguiendo los enlaces (_links) que devuelve la API en lugar de armar URLs a mano.

// Convierte un enlace absoluto en una ruta relativa, para que siempre pase por el mismo origen (nginx).
export function aRuta(href) {
  const url = new URL(href, window.location.origin)
  return url.pathname + url.search
}

async function procesar(respuesta) {
  const texto = await respuesta.text()
  const datos = texto ? JSON.parse(texto) : null
  if (!respuesta.ok) {
    const detalle = datos?.errores
      ? Object.values(datos.errores).join('. ')
      : datos?.detail || `Error ${respuesta.status}`
    const error = new Error(detalle)
    error.status = respuesta.status
    throw error
  }
  return datos
}

export async function consultarClima({ pais, ciudad, size }) {
  const params = new URLSearchParams({ pais, ciudad, page: '0', size: String(size) })
  return procesar(await fetch(`/api/v1/clima?${params}`, { headers: { Accept: 'application/hal+json' } }))
}

export async function seguirEnlace(href) {
  return procesar(await fetch(aRuta(href), { headers: { Accept: 'application/hal+json' } }))
}

export async function registrarClima(cuerpo) {
  return procesar(
    await fetch('/api/v1/clima', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/hal+json' },
      body: JSON.stringify(cuerpo),
    }),
  )
}

// Los registros vienen en _embedded bajo un nombre que define la API; tomamos la primera lista.
export function registrosDe(pagina) {
  const embebido = pagina?._embedded
  return embebido ? Object.values(embebido)[0] || [] : []
}
