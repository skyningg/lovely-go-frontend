
import { useEffect, useMemo, useState } from "react";
import api from "../services/api";

const ESTADOS = [
  { value: "pendiente", label: "Pendiente" },
  { value: "preparando", label: "Preparando" },
  { value: "en_camino", label: "En camino" },
  { value: "entregado", label: "Entregado" },
  { value: "incidencia", label: "Con incidencia" },
];

const FORMULARIO_INICIAL = {
  pedido: "",
  servicio: "",
  costo: "0.00",
  estado: "pendiente",
  paqueteria: "",
  numero_guia: "",
  fecha_envio: "",
  lugar_entrega: "",
  fecha_programada: "",
  horario: "",
  fecha_entrega: "",
  observaciones: "",
};

function obtenerLista(data) {
  return Array.isArray(data) ? data : data?.results || [];
}

function fechaLocal(value) {
  if (!value) return "";

  const fecha = new Date(value);
  const zona = fecha.getTimezoneOffset() * 60000;

  return new Date(fecha.getTime() - zona)
    .toISOString()
    .slice(0, 16);
}

function Entregas() {
  const [entregas, setEntregas] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [servicios, setServicios] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("todos");
  const [filtroTipo, setFiltroTipo] = useState("todos");

  const [modalAbierto, setModalAbierto] = useState(false);
  const [modalDetalle, setModalDetalle] = useState(false);
  const [entregaSeleccionada, setEntregaSeleccionada] = useState(null);
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensajeError, setMensajeError] = useState("");

  const [formulario, setFormulario] = useState(FORMULARIO_INICIAL);

  const cargarDatos = async () => {
    try {
      setCargando(true);
      setError("");

      const [resEntregas, resPedidos, resClientes, resServicios] =
        await Promise.all([
          api.get("entregas/"),
          api.get("pedidos/"),
          api.get("clientes/"),
          api.get("servicios/"),
        ]);

      setEntregas(obtenerLista(resEntregas.data));
      setPedidos(obtenerLista(resPedidos.data));
      setClientes(obtenerLista(resClientes.data));
      setServicios(obtenerLista(resServicios.data));
    } catch (err) {
      console.error("Error al cargar entregas:", err);
      setError("No fue posible cargar la información de entregas.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const serviciosEntrega = servicios.filter(
    (servicio) =>
      servicio.tipo === "envio_nacional" ||
      servicio.tipo === "entrega_local"
  );

  const pedidosConEntrega = new Set(
    entregas.map((entrega) => Number(entrega.pedido))
  );

  const pedidosDisponibles = pedidos.filter(
    (pedido) =>
      !pedidosConEntrega.has(Number(pedido.id)) &&
      pedido.estado !== "cancelado"
  );

  const servicioSeleccionado = servicios.find(
    (servicio) => Number(servicio.id) === Number(formulario.servicio)
  );

  const esEnvioNacional =
    servicioSeleccionado?.tipo === "envio_nacional";

  const esEntregaLocal =
    servicioSeleccionado?.tipo === "entrega_local";

  const obtenerCliente = (clienteId) => {
    const cliente = clientes.find(
      (item) => Number(item.id) === Number(clienteId)
    );

    return cliente
      ? `${cliente.nombre} ${cliente.apellidos || ""}`.trim()
      : `Cliente #${clienteId}`;
  };

  const obtenerPedido = (pedidoId) =>
    pedidos.find((pedido) => Number(pedido.id) === Number(pedidoId));

  const obtenerServicio = (servicioId) =>
    servicios.find((servicio) => Number(servicio.id) === Number(servicioId));

  const entregasFiltradas = useMemo(() => {
    return entregas.filter((entrega) => {
      const pedido = pedidos.find(
        (item) => Number(item.id) === Number(entrega.pedido)
      );

      const cliente = pedido
        ? `${clientes.find((c) => Number(c.id) === Number(pedido.cliente))?.nombre || ""} ${clientes.find((c) => Number(c.id) === Number(pedido.cliente))?.apellidos || ""}`.toLowerCase()
        : "";

      const servicio = servicios.find(
        (item) => Number(item.id) === Number(entrega.servicio)
      );

      const texto = busqueda.toLowerCase();

      const coincideBusqueda =
        String(entrega.id).includes(texto) ||
        String(entrega.pedido).includes(texto) ||
        (entrega.numero_guia || "").toLowerCase().includes(texto) ||
        (entrega.paqueteria || "").toLowerCase().includes(texto) ||
        (entrega.lugar_entrega || "").toLowerCase().includes(texto) ||
        cliente.includes(texto);

      const coincideEstado =
        filtroEstado === "todos" || entrega.estado === filtroEstado;

      const coincideTipo =
        filtroTipo === "todos" || servicio?.tipo === filtroTipo;

      return coincideBusqueda && coincideEstado && coincideTipo;
    });
  }, [entregas, pedidos, clientes, servicios, busqueda, filtroEstado, filtroTipo]);

  const estadisticas = {
    total: entregas.length,
    pendientes: entregas.filter((e) => e.estado === "pendiente").length,
    enCamino: entregas.filter((e) => e.estado === "en_camino").length,
    entregadas: entregas.filter((e) => e.estado === "entregado").length,
  };

  const abrirNuevaEntrega = () => {
    setFormulario(FORMULARIO_INICIAL);
    setEditando(false);
    setEntregaSeleccionada(null);
    setMensajeError("");
    setModalAbierto(true);
  };

  const abrirEdicion = (entrega) => {
    setFormulario({
      pedido: String(entrega.pedido),
      servicio: entrega.servicio ? String(entrega.servicio) : "",
      costo: entrega.costo ?? "0.00",
      estado: entrega.estado,
      paqueteria: entrega.paqueteria || "",
      numero_guia: entrega.numero_guia || "",
      fecha_envio: entrega.fecha_envio || "",
      lugar_entrega: entrega.lugar_entrega || "",
      fecha_programada: entrega.fecha_programada || "",
      horario: entrega.horario || "",
      fecha_entrega: fechaLocal(entrega.fecha_entrega),
      observaciones: entrega.observaciones || "",
    });

    setEntregaSeleccionada(entrega);
    setEditando(true);
    setMensajeError("");
    setModalAbierto(true);
  };

  const actualizarCampo = (campo, valor) => {
    setFormulario((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  };

  const guardarEntrega = async (e) => {
    e.preventDefault();
    setMensajeError("");

    if (!formulario.pedido || !formulario.servicio) {
      setMensajeError("Selecciona un pedido y un servicio.");
      return;
    }

    const servicio = servicios.find(
      (item) => Number(item.id) === Number(formulario.servicio)
    );

    if (!servicio) {
      setMensajeError("Selecciona un servicio válido.");
      return;
    }

    if (
      servicio.tipo === "envio_nacional" &&
      !formulario.paqueteria.trim()
    ) {
      setMensajeError("Debes indicar la paquetería.");
      return;
    }

    if (
      servicio.tipo === "entrega_local" &&
      !formulario.lugar_entrega.trim()
    ) {
      setMensajeError("Debes indicar el lugar de entrega.");
      return;
    }

    const datos = {
      pedido: Number(formulario.pedido),
      servicio: Number(formulario.servicio),
      costo: formulario.costo || "0.00",
      estado: formulario.estado,
      paqueteria:
        servicio.tipo === "envio_nacional"
          ? formulario.paqueteria.trim()
          : "",
      numero_guia:
        servicio.tipo === "envio_nacional"
          ? formulario.numero_guia.trim()
          : "",
      fecha_envio:
        servicio.tipo === "envio_nacional"
          ? formulario.fecha_envio || null
          : null,
      lugar_entrega:
        servicio.tipo === "entrega_local"
          ? formulario.lugar_entrega.trim()
          : "",
      fecha_programada:
        servicio.tipo === "entrega_local"
          ? formulario.fecha_programada || null
          : null,
      horario:
        servicio.tipo === "entrega_local"
          ? formulario.horario.trim()
          : "",
      fecha_entrega: formulario.fecha_entrega
        ? new Date(formulario.fecha_entrega).toISOString()
        : null,
      observaciones: formulario.observaciones.trim(),
    };

    try {
      setGuardando(true);

      if (editando && entregaSeleccionada) {
        await api.put(`entregas/${entregaSeleccionada.id}/`, datos);
      } else {
        await api.post("entregas/", datos);
      }

      setModalAbierto(false);
      await cargarDatos();
    } catch (err) {
      console.error("Error al guardar entrega:", err);

      const respuesta = err.response?.data;
      const mensajes = respuesta
        ? Object.entries(respuesta)
            .map(([campo, valor]) => {
              const detalle = Array.isArray(valor)
                ? valor.join(" ")
                : typeof valor === "object"
                  ? JSON.stringify(valor)
                  : valor;

              return `${campo}: ${detalle}`;
            })
            .join(" | ")
        : "No fue posible guardar la entrega.";

      setMensajeError(mensajes);
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (entrega, estado) => {
    try {
      await api.patch(`entregas/${entrega.id}/`, { estado });
      await cargarDatos();
    } catch (err) {
      console.error("Error al actualizar estado:", err);
      setError("No fue posible actualizar el estado de la entrega.");
    }
  };

  const eliminarEntrega = async (entrega) => {
    const confirmar = window.confirm(
      `¿Deseas eliminar la entrega #${entrega.id}?`
    );

    if (!confirmar) return;

    try {
      await api.delete(`entregas/${entrega.id}/`);
      await cargarDatos();
    } catch (err) {
      console.error("Error al eliminar entrega:", err);
      setError("No fue posible eliminar la entrega.");
    }
  };

  const verDetalle = (entrega) => {
    setEntregaSeleccionada(entrega);
    setModalDetalle(true);
  };

  const formatoFecha = (fecha) => {
    if (!fecha) return "—";
    return new Date(`${fecha}T00:00:00`).toLocaleDateString("es-MX");
  };

  const formatoFechaHora = (fecha) => {
    if (!fecha) return "—";
    return new Date(fecha).toLocaleString("es-MX");
  };

  const obtenerEtiquetaEstado = (estado) =>
    ESTADOS.find((item) => item.value === estado)?.label || estado;

  const obtenerTipoEntrega = (servicioId) => {
    const servicio = obtenerServicio(servicioId);

    if (servicio?.tipo === "envio_nacional") return "Envío nacional";
    if (servicio?.tipo === "entrega_local") return "Entrega local";

    return "Sin modalidad";
  };

  if (cargando) {
    return (
      <div className="page-container">
        <p className="pedidos-loading">Cargando entregas...</p>
      </div>
    );
  }

  return (
    <div className="page-container pedidos-page">
      <div className="page-heading">
        <div>
          <h1>Entregas</h1>
          <p>Administra los envíos y entregas de tus pedidos.</p>
        </div>

        <button
          className="btn-primary"
          onClick={abrirNuevaEntrega}
          disabled={pedidosDisponibles.length === 0}
        >
          + Nueva entrega
        </button>
      </div>

      {error && <div className="pedidos-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <span>Total de entregas</span>
          <strong>{estadisticas.total}</strong>
        </div>

        <div className="stat-card">
          <span>Pendientes</span>
          <strong>{estadisticas.pendientes}</strong>
        </div>

        <div className="stat-card">
          <span>En camino</span>
          <strong>{estadisticas.enCamino}</strong>
        </div>

        <div className="stat-card">
          <span>Entregadas</span>
          <strong>{estadisticas.entregadas}</strong>
        </div>
      </div>

      <div className="content-card">
        <div className="table-toolbar">
          <div>
            <h2>Listado de entregas</h2>
            <p>{entregasFiltradas.length} registros</p>
          </div>

          <div className="table-filters">
            <input
              className="search-box"
              type="text"
              placeholder="Buscar entrega, pedido, cliente o guía..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />

            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
            >
              <option value="todos">Todos los estados</option>
              {ESTADOS.map((estado) => (
                <option key={estado.value} value={estado.value}>
                  {estado.label}
                </option>
              ))}
            </select>

            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
            >
              <option value="todos">Todas las modalidades</option>
              <option value="envio_nacional">Envío nacional</option>
              <option value="entrega_local">Entrega local</option>
            </select>
          </div>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Folio</th>
                <th>Pedido</th>
                <th>Cliente</th>
                <th>Modalidad</th>
                <th>Destino / guía</th>
                <th>Estado</th>
                <th>Costo</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {entregasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan="8" className="empty-table">
                    No hay entregas que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : (
                entregasFiltradas.map((entrega) => {
                  const pedido = obtenerPedido(entrega.pedido);
                  const servicio = obtenerServicio(entrega.servicio);

                  return (
                    <tr key={entrega.id}>
                      <td>#{entrega.id}</td>
                      <td>#{entrega.pedido}</td>
                      <td>
                        {pedido
                          ? obtenerCliente(pedido.cliente)
                          : "—"}
                      </td>
                      <td>{obtenerTipoEntrega(entrega.servicio)}</td>
                      <td>
                        {servicio?.tipo === "envio_nacional"
                          ? entrega.numero_guia || entrega.paqueteria || "—"
                          : entrega.lugar_entrega || "—"}
                      </td>
                      <td>
                        <select
                          className={`pedido-status-select estado-${entrega.estado}`}
                          value={entrega.estado}
                          onChange={(e) =>
                            cambiarEstado(entrega, e.target.value)
                          }
                        >
                          {ESTADOS.map((estado) => (
                            <option key={estado.value} value={estado.value}>
                              {estado.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        ${Number(entrega.costo || 0).toFixed(2)}
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="action-button action-view"
                            title="Ver detalle"
                            onClick={() => verDetalle(entrega)}
                          >
                            Ver
                          </button>

                          <button
                            type="button"
                            className="action-button action-edit"
                            title="Editar"
                            onClick={() => abrirEdicion(entrega)}
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            className="action-button action-delete"
                            title="Eliminar"
                            onClick={() => eliminarEntrega(entrega)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalAbierto && (
        <div
          className="modal-overlay"
          onClick={() => !guardando && setModalAbierto(false)}
        >
          <div
            className="modal-content pedidos-modal entregas-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>{editando ? "Editar entrega" : "Nueva entrega"}</h2>
                <p>Registra la información del envío o entrega local.</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setModalAbierto(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={guardarEntrega}>
              <div className="modal-body">
                <div className="form-section">
                  <h3>Información general</h3>

                  <div className="form-grid">
                    <div className="form-group">
                      <label>Pedido *</label>
                      <select
                        value={formulario.pedido}
                        onChange={(e) =>
                          actualizarCampo("pedido", e.target.value)
                        }
                        disabled={editando}
                        required
                      >
                        <option value="">Selecciona un pedido</option>

                        {editando && entregaSeleccionada && (
                          <option value={entregaSeleccionada.pedido}>
                            Pedido #{entregaSeleccionada.pedido}
                          </option>
                        )}

                        {pedidosDisponibles.map((pedido) => (
                          <option key={pedido.id} value={pedido.id}>
                            Pedido #{pedido.id} —{" "}
                            {obtenerCliente(pedido.cliente)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Servicio *</label>
                      <select
                        value={formulario.servicio}
                        onChange={(e) =>
                          actualizarCampo("servicio", e.target.value)
                        }
                        required
                      >
                        <option value="">Selecciona una modalidad</option>

                        {serviciosEntrega.map((servicio) => (
                          <option key={servicio.id} value={servicio.id}>
                            {servicio.nombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Costo de entrega (MXN)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={formulario.costo}
                        onChange={(e) =>
                          actualizarCampo("costo", e.target.value)
                        }
                      />
                    </div>

                    <div className="form-group">
                      <label>Estado</label>
                      <select
                        value={formulario.estado}
                        onChange={(e) =>
                          actualizarCampo("estado", e.target.value)
                        }
                      >
                        {ESTADOS.map((estado) => (
                          <option key={estado.value} value={estado.value}>
                            {estado.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {esEnvioNacional && (
                  <div className="form-section">
                    <h3>Datos del envío nacional</h3>

                    <div className="form-grid">
                      <div className="form-group">
                        <label>Paquetería *</label>
                        <input
                          type="text"
                          placeholder="Ej. Correos de México, DHL..."
                          value={formulario.paqueteria}
                          onChange={(e) =>
                            actualizarCampo("paqueteria", e.target.value)
                          }
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label>Número de guía</label>
                        <input
                          type="text"
                          placeholder="Número de rastreo"
                          value={formulario.numero_guia}
                          onChange={(e) =>
                            actualizarCampo("numero_guia", e.target.value)
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label>Fecha de envío</label>
                        <input
                          type="date"
                          value={formulario.fecha_envio}
                          onChange={(e) =>
                            actualizarCampo("fecha_envio", e.target.value)
                          }
                        />
                      </div>
                    </div>
                  </div>
                )}

                {esEntregaLocal && (
                  <div className="form-section">
                    <h3>Datos de la entrega local</h3>

                    <div className="form-grid">
                      <div className="form-group">
                        <label>Lugar de entrega *</label>
                        <input
                          type="text"
                          placeholder="Lugar acordado con el cliente"
                          value={formulario.lugar_entrega}
                          onChange={(e) =>
                            actualizarCampo("lugar_entrega", e.target.value)
                          }
                          required
                        />
                      </div>

                      <div className="form-group">
                        <label>Fecha programada</label>
                        <input
                          type="date"
                          value={formulario.fecha_programada}
                          onChange={(e) =>
                            actualizarCampo("fecha_programada", e.target.value)
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label>Horario</label>
                        <input
                          type="text"
                          placeholder="Ej. 12:00 a 14:00"
                          value={formulario.horario}
                          onChange={(e) =>
                            actualizarCampo("horario", e.target.value)
                          }
                        />
                      </div>
                    </div>
                  </div>
                )}

                {!servicioSeleccionado && (
                  <p className="form-hint">
                    Selecciona un servicio para mostrar los campos de la
                    modalidad correspondiente.
                  </p>
                )}

                <div className="form-section">
                  <h3>Seguimiento</h3>

                  <div className="form-grid">
                    <div className="form-group">
                      <label>Fecha de entrega realizada</label>
                      <input
                        type="datetime-local"
                        value={formulario.fecha_entrega}
                        onChange={(e) =>
                          actualizarCampo("fecha_entrega", e.target.value)
                        }
                      />
                    </div>

                    <div className="form-group form-group-full">
                      <label>Observaciones</label>
                      <textarea
                        rows="3"
                        placeholder="Agrega información adicional..."
                        value={formulario.observaciones}
                        onChange={(e) =>
                          actualizarCampo("observaciones", e.target.value)
                        }
                      />
                    </div>
                  </div>
                </div>

                {mensajeError && (
                  <div className="pedidos-error">{mensajeError}</div>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setModalAbierto(false)}
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={guardando}
                >
                  {guardando
                    ? "Guardando..."
                    : editando
                      ? "Guardar cambios"
                      : "Registrar entrega"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalDetalle && entregaSeleccionada && (
        <div
          className="modal-overlay"
          onClick={() => setModalDetalle(false)}
        >
          <div
            className="modal-content pedidos-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>Entrega #{entregaSeleccionada.id}</h2>
                <p>Información y seguimiento de la entrega.</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setModalDetalle(false)}
              >
                ×
              </button>
            </div>

            <div className="modal-body">
              <div className="pedido-detail-grid">
                <div>
                  <span>Pedido</span>
                  <strong>#{entregaSeleccionada.pedido}</strong>
                </div>

                <div>
                  <span>Cliente</span>
                  <strong>
                    {obtenerPedido(entregaSeleccionada.pedido)
                      ? obtenerCliente(
                          obtenerPedido(entregaSeleccionada.pedido).cliente
                        )
                      : "—"}
                  </strong>
                </div>

                <div>
                  <span>Modalidad</span>
                  <strong>
                    {obtenerTipoEntrega(entregaSeleccionada.servicio)}
                  </strong>
                </div>

                <div>
                  <span>Estado</span>
                  <strong>
                    {obtenerEtiquetaEstado(entregaSeleccionada.estado)}
                  </strong>
                </div>

                <div>
                  <span>Costo</span>
                  <strong>
                    ${Number(entregaSeleccionada.costo || 0).toFixed(2)} MXN
                  </strong>
                </div>

                <div>
                  <span>Fecha de registro</span>
                  <strong>
                    {formatoFechaHora(entregaSeleccionada.fecha_creacion)}
                  </strong>
                </div>
              </div>

              <div className="pedido-detail-section">
                <h3>Datos de entrega</h3>

                {obtenerServicio(entregaSeleccionada.servicio)?.tipo ===
                "envio_nacional" ? (
                  <div className="pedido-detail-grid">
                    <div>
                      <span>Paquetería</span>
                      <strong>{entregaSeleccionada.paqueteria || "—"}</strong>
                    </div>

                    <div>
                      <span>Número de guía</span>
                      <strong>
                        {entregaSeleccionada.numero_guia || "—"}
                      </strong>
                    </div>

                    <div>
                      <span>Fecha de envío</span>
                      <strong>
                        {formatoFecha(entregaSeleccionada.fecha_envio)}
                      </strong>
                    </div>
                  </div>
                ) : (
                  <div className="pedido-detail-grid">
                    <div>
                      <span>Lugar de entrega</span>
                      <strong>
                        {entregaSeleccionada.lugar_entrega || "—"}
                      </strong>
                    </div>

                    <div>
                      <span>Fecha programada</span>
                      <strong>
                        {formatoFecha(entregaSeleccionada.fecha_programada)}
                      </strong>
                    </div>

                    <div>
                      <span>Horario</span>
                      <strong>{entregaSeleccionada.horario || "—"}</strong>
                    </div>
                  </div>
                )}
              </div>

              <div className="pedido-detail-section">
                <h3>Seguimiento</h3>

                <div className="pedido-detail-grid">
                  <div>
                    <span>Fecha de entrega realizada</span>
                    <strong>
                      {formatoFechaHora(entregaSeleccionada.fecha_entrega)}
                    </strong>
                  </div>
                </div>

                <div className="pedido-observaciones">
                  <span>Observaciones</span>
                  <p>
                    {entregaSeleccionada.observaciones || "Sin observaciones."}
                  </p>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                className="btn-secondary"
                onClick={() => setModalDetalle(false)}
              >
                Cerrar
              </button>

              <button
                className="btn-primary"
                onClick={() => {
                  setModalDetalle(false);
                  abrirEdicion(entregaSeleccionada);
                }}
              >
                Editar entrega
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Entregas;
