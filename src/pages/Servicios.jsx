
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Wrench,
  CheckCircle,
  XCircle,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import api from "../services/api";

function Servicios() {
  const [servicios, setServicios] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("todos");
  const [modalAbierto, setModalAbierto] = useState(false);
  const [servicioEditando, setServicioEditando] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const formularioInicial = {
    nombre: "",
    tipo: "",
    descripcion: "",
    disponible: true,
  };

  const [formulario, setFormulario] = useState(formularioInicial);

  const tiposServicio = [
    { valor: "cotizador_krw", etiqueta: "Cotizador KRW" },
    { valor: "cotizador_jpy", etiqueta: "Cotizador JPY" },
    { valor: "envio_nacional", etiqueta: "Envío nacional" },
    { valor: "entrega_local", etiqueta: "Entrega local" },
  ];

  const cargarServicios = async () => {
    try {
      setCargando(true);
      const respuesta = await api.get("servicios/");
      setServicios(respuesta.data);
      setError("");
    } catch (err) {
      console.error(err);
      setError("No fue posible cargar los servicios.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarServicios();
  }, []);

  const serviciosFiltrados = useMemo(() => {
    return servicios.filter((servicio) => {
      const coincideBusqueda =
        `${servicio.nombre} ${servicio.descripcion || ""}`
          .toLowerCase()
          .includes(busqueda.toLowerCase());

      const coincideTipo =
        filtroTipo === "todos" || servicio.tipo === filtroTipo;

      return coincideBusqueda && coincideTipo;
    });
  }, [servicios, busqueda, filtroTipo]);

  const disponibles = servicios.filter(
    (servicio) => servicio.disponible
  ).length;

  const desactivados = servicios.length - disponibles;

  const obtenerEtiquetaTipo = (tipo) => {
    return (
      tiposServicio.find((opcion) => opcion.valor === tipo)?.etiqueta ||
      tipo
    );
  };

  const abrirNuevo = () => {
    setServicioEditando(null);
    setFormulario(formularioInicial);
    setError("");
    setModalAbierto(true);
  };

  const abrirEdicion = (servicio) => {
    setServicioEditando(servicio);
    setFormulario({
      nombre: servicio.nombre,
      tipo: servicio.tipo,
      descripcion: servicio.descripcion || "",
      disponible: servicio.disponible,
    });
    setError("");
    setModalAbierto(true);
  };

  const cambiarCampo = (e) => {
    const { name, value, type, checked } = e.target;

    setFormulario((actual) => ({
      ...actual,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const guardarServicio = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setError("");

    try {
      if (servicioEditando) {
        await api.put(
          `servicios/${servicioEditando.id}/`,
          formulario
        );
      } else {
        await api.post("servicios/", formulario);
      }

      setModalAbierto(false);
      await cargarServicios();
    } catch (err) {
      console.error(err);
      const datos = err.response?.data;

      if (datos && typeof datos === "object") {
        setError(
          Object.entries(datos)
            .map(([campo, mensajes]) =>
              `${campo}: ${
                Array.isArray(mensajes)
                  ? mensajes.join(", ")
                  : mensajes
              }`
            )
            .join(" | ")
        );
      } else {
        setError("No fue posible guardar el servicio.");
      }
    } finally {
      setGuardando(false);
    }
  };

  const cambiarDisponibilidad = async (servicio) => {
    try {
      await api.patch(`servicios/${servicio.id}/`, {
        disponible: !servicio.disponible,
      });

      await cargarServicios();
    } catch (err) {
      console.error(err);
      alert("No fue posible cambiar la disponibilidad.");
    }
  };

  const eliminarServicio = async (servicio) => {
    const confirmar = window.confirm(
      `¿Seguro que deseas eliminar el servicio "${servicio.nombre}"?`
    );

    if (!confirmar) return;

    try {
      await api.delete(`servicios/${servicio.id}/`);
      await cargarServicios();
    } catch (err) {
      console.error(err);
      alert(
        err.response?.data?.detail ||
          "No fue posible eliminar el servicio. Puede estar relacionado con otros registros."
      );
    }
  };

  return (
    <div className="page-container">
      <div className="page-heading">
        <div>
          <h1>Servicios</h1>
          <p>Administra los servicios disponibles en Lovely GO.</p>
        </div>

        <button className="primary-button" onClick={abrirNuevo}>
          <Plus size={18} />
          Nuevo servicio
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <Wrench size={22} />
          </div>
          <div>
            <span>Total de servicios</span>
            <strong>{servicios.length}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <CheckCircle size={22} />
          </div>
          <div>
            <span>Disponibles</span>
            <strong>{disponibles}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <XCircle size={22} />
          </div>
          <div>
            <span>Desactivados</span>
            <strong>{desactivados}</strong>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="table-toolbar">
          <div>
            <h2>Listado de servicios</h2>
            <p>{serviciosFiltrados.length} registros</p>
          </div>

          <div className="toolbar-filters">
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              className="filter-select"
            >
              <option value="todos">Todos los tipos</option>
              {tiposServicio.map((tipo) => (
                <option key={tipo.valor} value={tipo.valor}>
                  {tipo.etiqueta}
                </option>
              ))}
            </select>

            <div className="search-box">
              <Search size={18} />
              <input
                type="text"
                placeholder="Buscar servicio..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
              />
            </div>
          </div>
        </div>

        {error && !modalAbierto && (
          <div className="error-message">{error}</div>
        )}

        {cargando ? (
          <p className="empty-message">Cargando servicios...</p>
        ) : serviciosFiltrados.length === 0 ? (
          <p className="empty-message">
            No se encontraron servicios.
          </p>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Servicio</th>
                  <th>Tipo</th>
                  <th>Descripción</th>
                  <th>Disponibilidad</th>
                  <th>Fecha de registro</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {serviciosFiltrados.map((servicio) => (
                  <tr key={servicio.id}>
                    <td>
                      <strong>{servicio.nombre}</strong>
                    </td>

                    <td>{obtenerEtiquetaTipo(servicio.tipo)}</td>

                    <td>
                      {servicio.descripcion || "Sin descripción"}
                    </td>

                    <td>
                      <span
                        className={`status-badge ${
                          servicio.disponible
                            ? "available"
                            : "unavailable"
                        }`}
                      >
                        {servicio.disponible
                          ? "Disponible"
                          : "Desactivado"}
                      </span>
                    </td>

                    <td>
                      {servicio.creado_en
                        ? new Date(
                            servicio.creado_en
                          ).toLocaleDateString("es-MX")
                        : "—"}
                    </td>

                    <td>
                      <div className="action-buttons">
                        <button
                          className="icon-button"
                          title="Editar"
                          onClick={() => abrirEdicion(servicio)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className="icon-button"
                          title={
                            servicio.disponible
                              ? "Desactivar"
                              : "Activar"
                          }
                          onClick={() =>
                            cambiarDisponibilidad(servicio)
                          }
                        >
                          {servicio.disponible ? (
                            <XCircle size={17} />
                          ) : (
                            <CheckCircle size={17} />
                          )}
                        </button>

                        <button
                          className="icon-button danger"
                          title="Eliminar"
                          onClick={() => eliminarServicio(servicio)}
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

      {modalAbierto && (
        <div
          className="modal-overlay"
          onClick={() => setModalAbierto(false)}
        >
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h2>
                  {servicioEditando
                    ? "Editar servicio"
                    : "Nuevo servicio"}
                </h2>
                <p>Completa la información del servicio.</p>
              </div>

              <button
                className="icon-button"
                onClick={() => setModalAbierto(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={guardarServicio}>
              <div className="form-grid">
                <div className="form-group full-width">
                  <label>Nombre del servicio *</label>
                  <input
                    name="nombre"
                    value={formulario.nombre}
                    onChange={cambiarCampo}
                    required
                    maxLength={100}
                  />
                </div>

                <div className="form-group full-width">
                  <label>Tipo de servicio *</label>
                  <select
                    name="tipo"
                    value={formulario.tipo}
                    onChange={cambiarCampo}
                    required
                  >
                    <option value="">Selecciona un tipo</option>
                    {tiposServicio.map((tipo) => (
                      <option
                        key={tipo.valor}
                        value={tipo.valor}
                      >
                        {tipo.etiqueta}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group full-width">
                  <label>Descripción</label>
                  <textarea
                    name="descripcion"
                    value={formulario.descripcion}
                    onChange={cambiarCampo}
                    rows="3"
                  />
                </div>

                <div className="form-group full-width checkbox-group">
                  <label>
                    <input
                      type="checkbox"
                      name="disponible"
                      checked={formulario.disponible}
                      onChange={cambiarCampo}
                    />
                    Servicio disponible
                  </label>
                </div>
              </div>

              {error && <div className="error-message">{error}</div>}

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setModalAbierto(false)}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={guardando}
                >
                  {guardando ? "Guardando..." : "Guardar servicio"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Servicios;
