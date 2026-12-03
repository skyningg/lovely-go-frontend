
import { useEffect, useState } from "react";
import {
  Search,
  ShoppingBag,
  Plus,
  X,
  Eye,
  Trash2,
  RefreshCw,
  FileText,
  Package,
} from "lucide-react";
import api from "../services/api";

const formatoDinero = (valor) =>
  Number(valor || 0).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
  });

const obtenerMensajeError = (error) => {
  const data = error.response?.data;

  if (!data) return "No fue posible conectar con el servidor.";

  if (typeof data === "string") return data;

  return Object.entries(data)
    .map(([campo, mensaje]) => {
      const texto = Array.isArray(mensaje)
        ? mensaje.join(", ")
        : typeof mensaje === "object"
          ? JSON.stringify(mensaje)
          : mensaje;

      return `${campo}: ${texto}`;
    })
    .join("\n");
};

const estados = [
  { value: "pendiente", label: "Pendiente" },
  { value: "en_proceso", label: "En proceso" },
  { value: "listo", label: "Listo" },
  { value: "entregado", label: "Entregado" },
  { value: "cancelado", label: "Cancelado" },
];

function Pedidos() {
  const [pedidos, setPedidos] = useState([]);
  const [cotizaciones, setCotizaciones] = useState([]);
  const [clientes, setClientes] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("todos");

  const [modalNuevo, setModalNuevo] = useState(false);
  const [modalDetalle, setModalDetalle] = useState(null);

  const [guardando, setGuardando] = useState(false);
  const [actualizandoEstado, setActualizandoEstado] = useState(null);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const [formulario, setFormulario] = useState({
    cotizacion: "",
    estado: "pendiente",
    observaciones: "",
  });

  const cargarDatos = async () => {
    setCargando(true);

    try {
      const [resPedidos, resCotizaciones, resClientes] =
        await Promise.all([
          api.get("pedidos/"),
          api.get("cotizaciones/"),
          api.get("clientes/"),
        ]);

      setPedidos(Array.isArray(resPedidos.data) ? resPedidos.data : []);
      setCotizaciones(
        Array.isArray(resCotizaciones.data)
          ? resCotizaciones.data
          : []
      );
      setClientes(
        Array.isArray(resClientes.data) ? resClientes.data : []
      );
    } catch (err) {
      setError(obtenerMensajeError(err));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const obtenerCliente = (pedido) => {
    const cotizacion = cotizaciones.find(
      (item) => Number(item.id) === Number(pedido.cotizacion)
    );

    const clienteId = pedido.cliente ?? cotizacion?.cliente;

    const cliente = clientes.find(
      (item) => Number(item.id) === Number(clienteId)
    );

    return cliente
      ? `${cliente.nombre} ${cliente.apellidos}`
      : `Cliente #${clienteId || "—"}`;
  };

  const obtenerEtiquetaEstado = (estado) => {
    return estados.find((item) => item.value === estado)?.label || estado;
  };

  const pedidosFiltrados = pedidos.filter((pedido) => {
    const cliente = obtenerCliente(pedido).toLowerCase();
    const folio = String(pedido.id);

    const coincideBusqueda =
      cliente.includes(busqueda.toLowerCase()) ||
      folio.includes(busqueda.toLowerCase());

    const coincideEstado =
      filtroEstado === "todos" || pedido.estado === filtroEstado;

    return coincideBusqueda && coincideEstado;
  });

  // Estadísticas
  const totalPedidos = pedidos.length;

  const pendientes = pedidos.filter(
    (item) => item.estado === "pendiente"
  ).length;

  const enProceso = pedidos.filter(
    (item) => item.estado === "en_proceso"
  ).length;

  const listos = pedidos.filter(
    (item) => item.estado === "listo"
  ).length;

  // Cotizaciones que todavía no tienen un pedido
  // y pertenecen a clientes activos.
  const cotizacionesDisponibles = cotizaciones.filter(
    (cotizacion) =>
      !pedidos.some(
        (pedido) =>
          Number(pedido.cotizacion) === Number(cotizacion.id)
      ) &&
      clientes.some(
        (cliente) =>
          Number(cliente.id) === Number(cotizacion.cliente) &&
          cliente.activo
      )
  );

  const abrirModalNuevo = () => {
    setFormulario({
      cotizacion: "",
      estado: "pendiente",
      observaciones: "",
    });

    setError("");
    setMensaje("");
    setModalNuevo(true);
  };

  const guardarPedido = async (e) => {
    e.preventDefault();
    setError("");
    setMensaje("");

    if (!formulario.cotizacion) {
      setError("Selecciona una cotización para registrar el pedido.");
      return;
    }

    const cotizacionSeleccionada = cotizaciones.find(
      (item) =>
        Number(item.id) === Number(formulario.cotizacion)
    );

    if (!cotizacionSeleccionada) {
      setError("No se encontró la cotización seleccionada.");
      return;
    }

    setGuardando(true);

    try {
      const respuesta = await api.post("pedidos/", {
        cliente: Number(cotizacionSeleccionada.cliente),
        cotizacion: Number(formulario.cotizacion),
        estado: formulario.estado,
        observaciones: formulario.observaciones.trim(),
      });

      await cargarDatos();

      setModalNuevo(false);
      setMensaje(
        `El pedido #${respuesta.data.id} se registró correctamente.`
      );
    } catch (err) {
      setError(obtenerMensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (pedido, nuevoEstado) => {
    setError("");
    setMensaje("");
    setActualizandoEstado(pedido.id);

    try {
      const respuesta = await api.patch(
        `pedidos/${pedido.id}/`,
        {
          estado: nuevoEstado,
        }
      );

      setPedidos((actuales) =>
        actuales.map((item) =>
          item.id === pedido.id ? respuesta.data : item
        )
      );

      if (modalDetalle?.id === pedido.id) {
        setModalDetalle(respuesta.data);
      }

      setMensaje(
        `El estado del pedido #${pedido.id} se actualizó.`
      );
    } catch (err) {
      setError(obtenerMensajeError(err));
    } finally {
      setActualizandoEstado(null);
    }
  };

  const eliminarPedido = async (pedido) => {
    const confirmar = window.confirm(
      `¿Seguro que deseas eliminar el pedido #${pedido.id}?`
    );

    if (!confirmar) return;

    setError("");
    setMensaje("");

    try {
      await api.delete(`pedidos/${pedido.id}/`);

      setPedidos((actuales) =>
        actuales.filter((item) => item.id !== pedido.id)
      );

      setModalDetalle(null);
      setMensaje(
        `El pedido #${pedido.id} se eliminó correctamente.`
      );
    } catch (err) {
      setError(obtenerMensajeError(err));
    }
  };

  const obtenerDetalles = (pedido) => pedido.detalles || [];

  return (
    <div className="page-container pedidos-page">
      <div className="page-heading">
        <div>
          <h1>Pedidos</h1>
          <p>
            Administra los pedidos generados a partir de tus cotizaciones.
          </p>
        </div>

        <button className="btn-primary" onClick={abrirModalNuevo}>
          <Plus size={18} />
          Nuevo pedido
        </button>
      </div>

      {mensaje && (
        <div className="cotizacion-success">{mensaje}</div>
      )}

      {error && (
        <div className="pedidos-error">
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <span>Total de pedidos</span>
          <strong>{totalPedidos}</strong>
          <ShoppingBag size={20} />
        </div>

        <div className="stat-card">
          <span>Pendientes</span>
          <strong>{pendientes}</strong>
          <FileText size={20} />
        </div>

        <div className="stat-card">
          <span>En proceso</span>
          <strong>{enProceso}</strong>
          <RefreshCw size={20} />
        </div>

        <div className="stat-card">
          <span>Listos</span>
          <strong>{listos}</strong>
          <Package size={20} />
        </div>
      </div>

      <div className="content-card">
        <div className="table-toolbar">
          <div>
            <h2>Listado de pedidos</h2>
            <p>{pedidosFiltrados.length} registros</p>
          </div>

          <div className="toolbar-filters">
            <div className="search-box">
              <Search size={17} />
              <input
                type="text"
                placeholder="Buscar por folio o cliente..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>

            <select
              className="filter-select"
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
            >
              <option value="todos">Todos los estados</option>

              {estados.map((estado) => (
                <option key={estado.value} value={estado.value}>
                  {estado.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {cargando ? (
          <div className="pedidos-loading">
            <RefreshCw className="spin" size={22} />
            Cargando pedidos...
          </div>
        ) : pedidosFiltrados.length === 0 ? (
          <div className="empty-state">
            <ShoppingBag size={38} />
            <h3>No hay pedidos para mostrar</h3>
            <p>
              {pedidos.length === 0
                ? "Registra tu primer pedido a partir de una cotización."
                : "Prueba con otra búsqueda o filtro."}
            </p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Folio</th>
                  <th>Cliente</th>
                  <th>Cotización</th>
                  <th>Fecha</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {pedidosFiltrados.map((pedido) => (
                  <tr key={pedido.id}>
                    <td>
                      <strong>#{pedido.id}</strong>
                    </td>

                    <td>{obtenerCliente(pedido)}</td>

                    <td>#{pedido.cotizacion}</td>

                    <td>
                      {pedido.fecha_creacion
                        ? new Date(
                            pedido.fecha_creacion
                          ).toLocaleDateString("es-MX")
                        : "—"}
                    </td>

                    <td>
                      <strong>
                        {formatoDinero(pedido.total_mxn)}
                      </strong>
                    </td>

                    <td>
                      <span
                        className={`pedido-estado estado-${pedido.estado}`}
                      >
                        {obtenerEtiquetaEstado(pedido.estado)}
                      </span>
                    </td>

                    <td>
                      <div className="table-actions">
                        <button
                          className="action-btn"
                          title="Ver detalles"
                          onClick={() => setModalDetalle(pedido)}
                        >
                          <Eye size={17} />
                        </button>

                        <select
                          className="pedido-status-select"
                          value={pedido.estado}
                          disabled={actualizandoEstado === pedido.id}
                          onChange={(e) =>
                            cambiarEstado(pedido, e.target.value)
                          }
                          title="Cambiar estado"
                        >
                          {estados.map((estado) => (
                            <option
                              key={estado.value}
                              value={estado.value}
                            >
                              {estado.label}
                            </option>
                          ))}
                        </select>

                        <button
                          className="action-btn action-danger"
                          title="Eliminar pedido"
                          onClick={() => eliminarPedido(pedido)}
                        >
                          <Trash2 size={17} />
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

      {modalNuevo && (
        <div
          className="modal-overlay"
          onClick={() => !guardando && setModalNuevo(false)}
        >
          <div
            className="modal-content pedidos-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>Registrar pedido</h2>
                <p>
                  Selecciona una cotización para generar el pedido.
                </p>
              </div>

              <button
                className="modal-close"
                onClick={() => setModalNuevo(false)}
                disabled={guardando}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={guardarPedido}>
              <div className="form-group">
                <label>Cotización *</label>

                <select
                  value={formulario.cotizacion}
                  onChange={(e) =>
                    setFormulario({
                      ...formulario,
                      cotizacion: e.target.value,
                    })
                  }
                  required
                >
                  <option value="">
                    Selecciona una cotización
                  </option>

                  {cotizacionesDisponibles.map((cotizacion) => (
                    <option
                      key={cotizacion.id}
                      value={cotizacion.id}
                    >
                      #{cotizacion.id} —{" "}
                      {obtenerCliente({
                        cotizacion: cotizacion.id,
                        cliente: cotizacion.cliente,
                      })}{" "}
                      — {cotizacion.moneda} —{" "}
                      {formatoDinero(cotizacion.total_mxn)}
                    </option>
                  ))}
                </select>
              </div>

              {formulario.cotizacion && (
                <div className="pedido-cotizacion-info">
                  <FileText size={19} />

                  <div>
                    <strong>
                      Cotización #{formulario.cotizacion}
                    </strong>

                    <span>
                      {formatoDinero(
                        cotizaciones.find(
                          (item) =>
                            Number(item.id) ===
                            Number(formulario.cotizacion)
                        )?.total_mxn
                      )}
                    </span>
                  </div>
                </div>
              )}

              <div className="form-group">
                <label>Estado inicial</label>

                <select
                  value={formulario.estado}
                  onChange={(e) =>
                    setFormulario({
                      ...formulario,
                      estado: e.target.value,
                    })
                  }
                >
                  {estados.map((estado) => (
                    <option
                      key={estado.value}
                      value={estado.value}
                    >
                      {estado.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Observaciones</label>

                <textarea
                  rows="3"
                  placeholder="Notas adicionales del pedido..."
                  value={formulario.observaciones}
                  onChange={(e) =>
                    setFormulario({
                      ...formulario,
                      observaciones: e.target.value,
                    })
                  }
                />
              </div>

              {error && (
                <div className="pedidos-error">{error}</div>
              )}

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setModalNuevo(false)}
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={
                    guardando ||
                    cotizacionesDisponibles.length === 0
                  }
                >
                  {guardando
                    ? "Registrando..."
                    : "Registrar pedido"}
                </button>
              </div>

              {cotizacionesDisponibles.length === 0 && (
                <p className="pedido-hint">
                  No hay cotizaciones disponibles para generar un pedido.
                </p>
              )}
            </form>
          </div>
        </div>
      )}

      {modalDetalle && (
        <div
          className="modal-overlay"
          onClick={() => setModalDetalle(null)}
        >
          <div
            className="modal-content pedidos-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>Pedido #{modalDetalle.id}</h2>
                <p>Detalle del pedido registrado.</p>
              </div>

              <button
                className="modal-close"
                onClick={() => setModalDetalle(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="pedido-detail-grid">
              <div>
                <span>Cliente</span>
                <strong>{obtenerCliente(modalDetalle)}</strong>
              </div>

              <div>
                <span>Cotización</span>
                <strong>#{modalDetalle.cotizacion}</strong>
              </div>

              <div>
                <span>Estado</span>
                <strong>
                  {obtenerEtiquetaEstado(modalDetalle.estado)}
                </strong>
              </div>

              <div>
                <span>Fecha de registro</span>
                <strong>
                  {modalDetalle.fecha_creacion
                    ? new Date(
                        modalDetalle.fecha_creacion
                      ).toLocaleDateString("es-MX")
                    : "—"}
                </strong>
              </div>
            </div>

            <div className="pedido-detail-section">
              <h3>Productos del pedido</h3>

              {obtenerDetalles(modalDetalle).length === 0 ? (
                <p className="pedido-hint">
                  No se recibieron detalles del pedido.
                </p>
              ) : (
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th>Cantidad</th>
                        <th>Precio unitario</th>
                        <th>Subtotal</th>
                      </tr>
                    </thead>

                    <tbody>
                      {obtenerDetalles(modalDetalle).map((detalle) => (
                        <tr key={detalle.id}>
                          <td>{detalle.producto_nombre}</td>

                          <td>{detalle.cantidad}</td>

                          <td>
                            {formatoDinero(
                              detalle.precio_unitario_mxn
                            )}
                          </td>

                          <td>
                            <strong>
                              {formatoDinero(detalle.subtotal_mxn)}
                            </strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="pedido-total">
              <span>Total del pedido</span>
              <strong>
                {formatoDinero(modalDetalle.total_mxn)}
              </strong>
            </div>

            {modalDetalle.observaciones && (
              <div className="pedido-observaciones">
                <strong>Observaciones</strong>
                <p>{modalDetalle.observaciones}</p>
              </div>
            )}

            <div className="modal-footer">
              <button
                className="btn-secondary"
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

export default Pedidos;
