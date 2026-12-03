
import { useEffect, useState } from "react";
import {
  Search,
  FileText,
  Plus,
  X,
  Trash2,
  Eye,
  RefreshCw,
  Package,
  UserRound,
  Calculator,
} from "lucide-react";
import api from "../services/api";

const formatoDinero = (valor) =>
  Number(valor || 0).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
  });

const nombreCliente = (cliente) =>
  `${cliente?.nombre || ""} ${cliente?.apellidos || ""}`.trim();

const obtenerMensajeError = (error) => {
  const data = error.response?.data;

  if (!data) {
    return "Ocurrió un error al comunicarse con el servidor.";
  }

  if (typeof data === "string") return data;

  return Object.entries(data)
    .map(([campo, mensajes]) => {
      const texto = Array.isArray(mensajes)
        ? mensajes.join(", ")
        : typeof mensajes === "object"
          ? JSON.stringify(mensajes)
          : mensajes;

      return `${campo}: ${texto}`;
    })
    .join(" | ");
};

function Cotizaciones() {
  const [cotizaciones, setCotizaciones] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [productos, setProductos] = useState([]);

  const [busqueda, setBusqueda] = useState("");
  const [filtroMoneda, setFiltroMoneda] = useState("todas");

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const [modalAbierto, setModalAbierto] = useState(false);
  const [modalDetalle, setModalDetalle] = useState(null);

  const [cliente, setCliente] = useState("");
  const [moneda, setMoneda] = useState("KRW");
  const [servicio, setServicio] = useState("");
  const [detalles, setDetalles] = useState([
    { producto: "", precio_original: "", cantidad: 1 },
  ]);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      setError("");

      const [
        respuestaCotizaciones,
        respuestaClientes,
        respuestaServicios,
        respuestaProductos,
      ] = await Promise.all([
        api.get("cotizaciones/"),
        api.get("clientes/"),
        api.get("servicios/"),
        api.get("productos/"),
      ]);

      setCotizaciones(respuestaCotizaciones.data);
      setClientes(respuestaClientes.data);
      setServicios(respuestaServicios.data);
      setProductos(respuestaProductos.data);
    } catch (err) {
      console.error(err);
      setError("No fue posible cargar la información del módulo.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const clientesActivos = clientes.filter((item) => item.activo);
  const serviciosDisponibles = servicios.filter((item) => item.disponible);
  const productosDisponibles = productos.filter((item) => item.disponible);

  const tipoServicio = moneda === "KRW"
    ? "cotizador_krw"
    : "cotizador_jpy";

  const serviciosMoneda = serviciosDisponibles.filter(
    (item) => item.tipo === tipoServicio
  );

  const clienteSeleccionado = clientes.find(
    (item) => String(item.id) === String(cliente)
  );

  const servicioSeleccionado = servicios.find(
    (item) => String(item.id) === String(servicio)
  );

  const cotizacionesFiltradas = cotizaciones.filter((item) => {
    const clienteEncontrado = clientes.find(
      (c) => c.id === item.cliente
    );

    const servicioEncontrado = servicios.find(
      (s) => s.id === item.servicio
    );

    const texto = [
      item.id,
      nombreCliente(clienteEncontrado),
      servicioEncontrado?.nombre || "",
      item.moneda,
    ].join(" ").toLowerCase();

    const coincideBusqueda = texto.includes(busqueda.toLowerCase());
    const coincideMoneda =
      filtroMoneda === "todas" || item.moneda === filtroMoneda;

    return coincideBusqueda && coincideMoneda;
  });

  const abrirModal = () => {
    setCliente("");
    setMoneda("KRW");
    setServicio("");
    setDetalles([
      { producto: "", precio_original: "", cantidad: 1 },
    ]);
    setError("");
    setMensaje("");
    setModalAbierto(true);
  };

  const cambiarMoneda = (nuevaMoneda) => {
    setMoneda(nuevaMoneda);
    setServicio("");
  };

  const actualizarDetalle = (indice, campo, valor) => {
    setDetalles((actuales) =>
      actuales.map((detalle, posicion) =>
        posicion === indice
          ? { ...detalle, [campo]: valor }
          : detalle
      )
    );
  };

  const agregarDetalle = () => {
    setDetalles((actuales) => [
      ...actuales,
      { producto: "", precio_original: "", cantidad: 1 },
    ]);
  };

  const eliminarDetalle = (indice) => {
    setDetalles((actuales) =>
      actuales.filter((_, posicion) => posicion !== indice)
    );
  };

  const guardarCotizacion = async (e) => {
    e.preventDefault();
    setError("");
    setMensaje("");

    if (!cliente || !servicio) {
      setError("Selecciona un cliente y un servicio.");
      return;
    }

    if (detalles.length === 0) {
      setError("Agrega al menos un producto.");
      return;
    }

    for (let i = 0; i < detalles.length; i++) {
      const detalle = detalles[i];

      if (!detalle.producto) {
        setError(`Selecciona el producto de la fila ${i + 1}.`);
        return;
      }

      if (
        detalle.precio_original === "" ||
        !Number.isFinite(Number(detalle.precio_original)) ||
        Number(detalle.precio_original) <= 0
      ) {
        setError(`El precio de la fila ${i + 1} debe ser mayor que cero.`);
        return;
      }

      if (
        !Number.isInteger(Number(detalle.cantidad)) ||
        Number(detalle.cantidad) < 1
      ) {
        setError(`La cantidad de la fila ${i + 1} debe ser un entero mayor que cero.`);
        return;
      }
    }

    setGuardando(true);

    let cotizacionCreada = null;

    try {
      // Primero se registra la cotización general.
      const respuesta = await api.post("cotizaciones/", {
        cliente: Number(cliente),
        servicio: Number(servicio),
        moneda,
      });

      cotizacionCreada = respuesta.data;

      // Después se registran sus productos.
      for (const detalle of detalles) {
        await api.post("detalles-cotizacion/", {
          cotizacion: cotizacionCreada.id,
          producto: Number(detalle.producto),
          precio_original: Number(detalle.precio_original).toFixed(2),
          cantidad: Number(detalle.cantidad),
        });
      }

      // Se consulta nuevamente para obtener el total y los detalles calculados.
      const resultadoFinal = await api.get(
        `cotizaciones/${cotizacionCreada.id}/`
      );

      setCotizaciones((actuales) => [
        resultadoFinal.data,
        ...actuales,
      ]);

      setModalAbierto(false);
      setModalDetalle(resultadoFinal.data);
      setMensaje(`La cotización #${cotizacionCreada.id} se registró correctamente.`);
    } catch (err) {
      console.error(err);

      if (cotizacionCreada) {
        try {
          const actualizada = await api.get(
            `cotizaciones/${cotizacionCreada.id}/`
          );

          setCotizaciones((actuales) => [
            actualizada.data,
            ...actuales.filter((item) => item.id !== actualizada.data.id),
          ]);

          setError(
            `La cotización #${cotizacionCreada.id} se creó, pero no se pudieron registrar todos sus productos. ${obtenerMensajeError(err)}`
          );
        } catch {
          setError(
            `La cotización #${cotizacionCreada.id} pudo haberse creado, pero no se pudieron completar sus detalles. ${obtenerMensajeError(err)}`
          );
        }
      } else {
        setError(obtenerMensajeError(err));
      }
    } finally {
      setGuardando(false);
    }
  };

  const verDetalle = async (cotizacion) => {
    try {
      const respuesta = await api.get(`cotizaciones/${cotizacion.id}/`);
      setModalDetalle(respuesta.data);
    } catch (err) {
      console.error(err);
      setError("No fue posible consultar el detalle de la cotización.");
    }
  };

  const clienteDeCotizacion = (id) =>
    nombreCliente(clientes.find((item) => item.id === id)) || `Cliente #${id}`;

  const servicioDeCotizacion = (id) =>
    servicios.find((item) => item.id === id)?.nombre || `Servicio #${id}`;

  return (
    <div className="page-container cotizaciones-page">
      <div className="page-heading">
        <div>
          <h1>Cotizaciones</h1>
          <p>Consulta y registra cotizaciones de Lovely GO.</p>
        </div>

        <button className="primary-button" onClick={abrirModal}>
          <Plus size={18} />
          Nueva cotización
        </button>
      </div>

      <div className="stats-grid cotizaciones-stats">
        <div className="stat-card">
          <div className="stat-icon">
            <FileText size={22} />
          </div>
          <div>
            <span>Total de cotizaciones</span>
            <strong>{cotizaciones.length}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Calculator size={22} />
          </div>
          <div>
            <span>Cotizaciones KRW</span>
            <strong>
              {cotizaciones.filter((item) => item.moneda === "KRW").length}
            </strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Package size={22} />
          </div>
          <div>
            <span>Cotizaciones JPY</span>
            <strong>
              {cotizaciones.filter((item) => item.moneda === "JPY").length}
            </strong>
          </div>
        </div>
      </div>

      {mensaje && (
        <div className="cotizacion-success">
          {mensaje}
          <button onClick={() => setMensaje("")} aria-label="Cerrar mensaje">
            <X size={16} />
          </button>
        </div>
      )}

      {error && !modalAbierto && (
        <div className="error-message">{error}</div>
      )}

      <div className="content-card">
        <div className="table-toolbar">
          <div>
            <h2>Listado de cotizaciones</h2>
            <p>{cotizacionesFiltradas.length} registros</p>
          </div>

          <div className="toolbar-filters">
            <select
              className="filter-select"
              value={filtroMoneda}
              onChange={(e) => setFiltroMoneda(e.target.value)}
            >
              <option value="todas">Todas las monedas</option>
              <option value="KRW">Won coreano (KRW)</option>
              <option value="JPY">Yen japonés (JPY)</option>
            </select>

            <div className="search-box">
              <Search size={18} />
              <input
                type="text"
                placeholder="Buscar cotización..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>

            <button
              className="icon-button"
              onClick={cargarDatos}
              title="Actualizar"
              disabled={cargando}
            >
              <RefreshCw size={17} />
            </button>
          </div>
        </div>

        {cargando ? (
          <p className="empty-message">Cargando cotizaciones...</p>
        ) : cotizacionesFiltradas.length === 0 ? (
          <p className="empty-message">
            No hay cotizaciones que coincidan con la búsqueda.
          </p>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Folio</th>
                  <th>Cliente</th>
                  <th>Servicio</th>
                  <th>Moneda</th>
                  <th>Tipo de cambio</th>
                  <th>Total MXN</th>
                  <th>Fecha</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {cotizacionesFiltradas.map((item) => (
                  <tr key={item.id}>
                    <td><strong>#{item.id}</strong></td>
                    <td>{clienteDeCotizacion(item.cliente)}</td>
                    <td>{servicioDeCotizacion(item.servicio)}</td>
                    <td>
                      <span className={`cotizacion-moneda ${item.moneda.toLowerCase()}`}>
                        {item.moneda}
                      </span>
                    </td>
                    <td>{item.tipo_cambio_mxn ?? "—"}</td>
                    <td>
                      <strong>{formatoDinero(item.total_mxn)}</strong>
                    </td>
                    <td>
                      {item.fecha_creacion
                        ? new Date(item.fecha_creacion).toLocaleDateString("es-MX")
                        : "—"}
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="icon-button"
                          onClick={() => verDetalle(item)}
                          title="Ver cotización"
                        >
                          <Eye size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalAbierto && (
        <div className="modal-overlay">
          <div className="modal-card cotizacion-modal">
            <div className="modal-header">
              <div>
                <h2>Nueva cotización</h2>
                <p>Completa los datos y agrega los productos.</p>
              </div>
              <button
                className="icon-button"
                onClick={() => !guardando && setModalAbierto(false)}
                disabled={guardando}
                aria-label="Cerrar"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={guardarCotizacion}>
              <div className="cotizacion-section">
                <h3><UserRound size={17} /> Datos generales</h3>

                <div className="form-group">
                  <label>Cliente *</label>
                  <select
                    value={cliente}
                    onChange={(e) => setCliente(e.target.value)}
                    required
                  >
                    <option value="">Selecciona un cliente</option>
                    {clientesActivos.map((item) => (
                      <option key={item.id} value={item.id}>
                        {nombreCliente(item)}
                      </option>
                    ))}
                  </select>
                  {clientesActivos.length === 0 && (
                    <small>No hay clientes activos registrados.</small>
                  )}
                </div>

                <div className="form-group">
                  <label>Moneda *</label>
                  <div className="cotizacion-currency-options">
                    <button
                      type="button"
                      className={moneda === "KRW" ? "selected" : ""}
                      onClick={() => cambiarMoneda("KRW")}
                    >
                      KRW · Won coreano
                    </button>
                    <button
                      type="button"
                      className={moneda === "JPY" ? "selected" : ""}
                      onClick={() => cambiarMoneda("JPY")}
                    >
                      JPY · Yen japonés
                    </button>
                  </div>
                </div>

                <div className="form-group">
                  <label>Servicio *</label>
                  <select
                    value={servicio}
                    onChange={(e) => setServicio(e.target.value)}
                    required
                  >
                    <option value="">Selecciona un servicio</option>
                    {serviciosMoneda.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.nombre}
                      </option>
                    ))}
                  </select>
                  {serviciosMoneda.length === 0 && (
                    <small>
                      No hay un servicio disponible para esta moneda.
                    </small>
                  )}
                </div>
              </div>

              <div className="cotizacion-section">
                <div className="cotizacion-products-heading">
                  <h3><Package size={17} /> Productos</h3>
                  <button
                    type="button"
                    className="cotizacion-add-button"
                    onClick={agregarDetalle}
                  >
                    <Plus size={16} /> Agregar producto
                  </button>
                </div>

                {detalles.map((detalle, indice) => (
                  <div className="cotizacion-product-row" key={indice}>
                    <div className="cotizacion-product-title">
                      <strong>Producto {indice + 1}</strong>
                      {detalles.length > 1 && (
                        <button
                          type="button"
                          className="cotizacion-remove-button"
                          onClick={() => eliminarDetalle(indice)}
                          title="Eliminar producto"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>

                    <div className="form-group">
                      <label>Producto *</label>
                      <select
                        value={detalle.producto}
                        onChange={(e) =>
                          actualizarDetalle(indice, "producto", e.target.value)
                        }
                        required
                      >
                        <option value="">Selecciona un producto</option>
                        {productosDisponibles.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.nombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="cotizacion-product-fields">
                      <div className="form-group">
                        <label>Precio original ({moneda}) *</label>
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          placeholder="Ej. 15000"
                          value={detalle.precio_original}
                          onChange={(e) =>
                            actualizarDetalle(indice, "precio_original", e.target.value)
                          }
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label>Cantidad *</label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={detalle.cantidad}
                          onChange={(e) =>
                            actualizarDetalle(indice, "cantidad", e.target.value)
                          }
                          required
                        />
                      </div>
                    </div>
                  </div>
                ))}

                {productosDisponibles.length === 0 && (
                  <p className="cotizacion-hint">
                    No hay productos disponibles. Registra o activa un producto primero.
                  </p>
                )}
              </div>

              <div className="cotizacion-info">
                <Calculator size={19} />
                <p>
                  El tipo de cambio, las comisiones y el total se calcularán
                  automáticamente al guardar la cotización.
                </p>
              </div>

              {error && <div className="error-message">{error}</div>}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setModalAbierto(false)}
                  disabled={guardando}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="primary-button"
                  disabled={
                    guardando ||
                    clientesActivos.length === 0 ||
                    serviciosMoneda.length === 0 ||
                    productosDisponibles.length === 0
                  }
                >
                  {guardando ? "Guardando..." : "Guardar cotización"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalDetalle && (
        <div className="modal-overlay">
          <div className="modal-card cotizacion-modal cotizacion-detail-modal">
            <div className="modal-header">
              <div>
                <h2>Cotización #{modalDetalle.id}</h2>
                <p>Detalle de la cotización registrada.</p>
              </div>
              <button
                className="icon-button"
                onClick={() => setModalDetalle(null)}
                aria-label="Cerrar"
              >
                <X size={19} />
              </button>
            </div>

            <div className="cotizacion-detail-summary">
              <div>
                <span>Cliente</span>
                <strong>{clienteDeCotizacion(modalDetalle.cliente)}</strong>
              </div>
              <div>
                <span>Servicio</span>
                <strong>{servicioDeCotizacion(modalDetalle.servicio)}</strong>
              </div>
              <div>
                <span>Moneda</span>
                <strong>{modalDetalle.moneda}</strong>
              </div>
              <div>
                <span>Tipo de cambio</span>
                <strong>{modalDetalle.tipo_cambio_mxn}</strong>
              </div>
              <div>
                <span>Fecha</span>
                <strong>
                  {modalDetalle.fecha_creacion
                    ? new Date(modalDetalle.fecha_creacion).toLocaleDateString("es-MX")
                    : "—"}
                </strong>
              </div>
            </div>

            <h3 className="cotizacion-detail-title">Productos cotizados</h3>

            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Precio original</th>
                    <th>Cantidad</th>
                    <th>Comisión / unidad</th>
                    <th>Subtotal MXN</th>
                  </tr>
                </thead>
                <tbody>
                  {(modalDetalle.detalles || []).map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.producto_nombre}</strong></td>
                      <td>
                        {Number(item.precio_original).toLocaleString("es-MX")}{" "}
                        {modalDetalle.moneda}
                      </td>
                      <td>{item.cantidad}</td>
                      <td>{formatoDinero(item.comision_por_unidad_mxn)}</td>
                      <td><strong>{formatoDinero(item.subtotal_mxn)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="cotizacion-total">
              <span>Total de la cotización</span>
              <strong>{formatoDinero(modalDetalle.total_mxn)}</strong>
            </div>

            <div className="modal-actions">
              <button
                className="primary-button"
                onClick={() => setModalDetalle(null)}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Cotizaciones;
