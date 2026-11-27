import { useState } from 'react'
import { consultarClima, registrarClima, registrosDe, seguirEnlace } from './api.js'

const CONDICIONES = ['DESPEJADO', 'NUBLADO', 'LLUVIA', 'TORMENTA', 'NIEVE', 'NIEBLA']

const FORM_INICIAL = {
  pais: '', ciudad: '', codigoPais: '', latitud: '', longitud: '',
  temperatura: '', sensacionTermica: '', humedad: '', presion: '',
  velocidadViento: '', direccionViento: '', precipitacion: '',
  condicion: 'DESPEJADO', descripcion: '',
}

const numero = (v) => (v === '' ? null : Number(v))
const texto = (v) => (v.trim() === '' ? null : v.trim())

function Consulta() {
  const [filtro, setFiltro] = useState({ pais: 'Colombia', ciudad: 'Medellín', size: 5 })
  const [pagina, setPagina] = useState(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  async function ejecutar(accion) {
    setCargando(true)
    setError('')
    try {
      setPagina(await accion())
    } catch (e) {
      setPagina(null)
      setError(e.message)
    } finally {
      setCargando(false)
    }
  }

  const buscar = (e) => {
    e.preventDefault()
    ejecutar(() => consultarClima(filtro))
  }

  const enlaces = pagina?._links || {}
  const registros = registrosDe(pagina)

  return (
    <section>
      <h2>Consultar clima</h2>
      <form className="fila" onSubmit={buscar}>
        <label>País<input value={filtro.pais} onChange={(e) => setFiltro({ ...filtro, pais: e.target.value })} required /></label>
        <label>Ciudad<input value={filtro.ciudad} onChange={(e) => setFiltro({ ...filtro, ciudad: e.target.value })} required /></label>
        <label>Por página
          <select value={filtro.size} onChange={(e) => setFiltro({ ...filtro, size: Number(e.target.value) })}>
            {[5, 10, 20].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <button type="submit" disabled={cargando}>Buscar</button>
      </form>

      {error && <p className="error">{error}</p>}

      {pagina && (
        <>
          <p className="meta">
            {pagina.page.totalElements} observaciones · página {pagina.page.number + 1} de {Math.max(pagina.page.totalPages, 1)}
          </p>
          <table>
            <thead>
              <tr><th>Fecha</th><th>Temp. °C</th><th>Sensación °C</th><th>Humedad %</th><th>Presión hPa</th><th>Viento km/h</th><th>Lluvia mm</th><th>Condición</th></tr>
            </thead>
            <tbody>
              {registros.map((r) => (
                <tr key={r.id}>
                  <td>{new Date(r.fechaObservacion).toLocaleString()}</td>
                  <td>{r.temperatura}</td><td>{r.sensacionTermica ?? '-'}</td><td>{r.humedad}</td>
                  <td>{r.presion ?? '-'}</td><td>{r.velocidadViento ?? '-'}</td><td>{r.precipitacion ?? '-'}</td>
                  <td>{r.condicion}</td>
                </tr>
              ))}
              {registros.length === 0 && <tr><td colSpan="8">Sin observaciones en esta página.</td></tr>}
            </tbody>
          </table>
          <div className="paginacion">
            {['first', 'prev', 'next', 'last'].map((rel) => (
              <button key={rel} disabled={!enlaces[rel] || cargando}
                onClick={() => ejecutar(() => seguirEnlace(enlaces[rel].href))}>
                {{ first: 'Primera', prev: 'Anterior', next: 'Siguiente', last: 'Última' }[rel]}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  )
}

function Registro() {
  const [form, setForm] = useState(FORM_INICIAL)
  const [resultado, setResultado] = useState(null)
  const [error, setError] = useState('')
  const campo = (nombre) => ({ value: form[nombre], onChange: (e) => setForm({ ...form, [nombre]: e.target.value }) })

  async function enviar(e) {
    e.preventDefault()
    setError('')
    setResultado(null)
    try {
      const creado = await registrarClima({
        pais: form.pais.trim(), ciudad: form.ciudad.trim(), codigoPais: texto(form.codigoPais),
        latitud: numero(form.latitud), longitud: numero(form.longitud),
        temperatura: numero(form.temperatura), sensacionTermica: numero(form.sensacionTermica),
        humedad: numero(form.humedad), presion: numero(form.presion),
        velocidadViento: numero(form.velocidadViento), direccionViento: numero(form.direccionViento),
        precipitacion: numero(form.precipitacion), condicion: form.condicion, descripcion: texto(form.descripcion),
      })
      setResultado(creado)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section>
      <h2>Registrar clima</h2>
      <form className="rejilla" onSubmit={enviar}>
        <label>País *<input {...campo('pais')} required /></label>
        <label>Ciudad *<input {...campo('ciudad')} required /></label>
        <label>Código país (ISO-2)<input {...campo('codigoPais')} maxLength={2} /></label>
        <label>Latitud<input type="number" step="any" {...campo('latitud')} /></label>
        <label>Longitud<input type="number" step="any" {...campo('longitud')} /></label>
        <label>Temperatura °C *<input type="number" step="any" {...campo('temperatura')} required /></label>
        <label>Sensación térmica °C<input type="number" step="any" {...campo('sensacionTermica')} /></label>
        <label>Humedad % *<input type="number" {...campo('humedad')} required /></label>
        <label>Presión hPa<input type="number" step="any" {...campo('presion')} /></label>
        <label>Viento km/h<input type="number" step="any" {...campo('velocidadViento')} /></label>
        <label>Dirección viento °<input type="number" {...campo('direccionViento')} /></label>
        <label>Precipitación mm<input type="number" step="any" {...campo('precipitacion')} /></label>
        <label>Condición *
          <select {...campo('condicion')}>{CONDICIONES.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="ancha">Descripción<input {...campo('descripcion')} /></label>
        <button type="submit">Guardar</button>
      </form>
      {error && <p className="error">{error}</p>}
      {resultado && (
        <p className="ok">
          Registrado (id {resultado.id}). Enlace: <code>{resultado._links.self.href}</code>
        </p>
      )}
    </section>
  )
}

export default function App() {
  const [vista, setVista] = useState('consulta')
  return (
    <main>
      <header>
        <h1>Icarus · Clima por ciudad</h1>
        <nav>
          <button className={vista === 'consulta' ? 'activa' : ''} onClick={() => setVista('consulta')}>Consultar</button>
          <button className={vista === 'registro' ? 'activa' : ''} onClick={() => setVista('registro')}>Registrar</button>
        </nav>
      </header>
      {vista === 'consulta' ? <Consulta /> : <Registro />}
      <footer>API v1 · <a href="/swagger-ui.html">Swagger UI</a></footer>
    </main>
  )
}
