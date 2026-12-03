
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Users,
  CheckCircle,
  XCircle,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import api from "../services/api";

function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [modalAbierto, setModalAbierto] = useState(false);
  const [clienteEditando, setClienteEditando] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const formularioInicial = {
    nombre: "",
    apellidos: "",
    correo: "",
    telefono: "",
    activo: true,
  };

  const [formulario, setFormulario] = useState(formularioInicial);

  const cargarClientes = async () => {
    try {
      setCargando(true);
      const respuesta = await api.get("clientes/");
      setClientes(respuesta.data);
      setError("");
    } catch (err) {
      console.error(err);
      setError("No fue posible cargar los clientes.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarClientes();
  }, []);

  const clientesFiltrados = useMemo(() => {
    const texto = busqueda.toLowerCase();

    return clientes.filter((cliente) =>
      `${cliente.nombre} ${cliente.apellidos} ${cliente.correo} ${cliente.telefono || ""}`
        .toLowerCase()
        .includes(texto)
    );
  }, [clientes, busqueda]);

  const activos = clientes.filter((cliente) => cliente.activo).length;
  const inactivos = clientes.length - activos;

  const abrirNuevo = () => {
    setClienteEditando(null);
    setFormulario(formularioInicial);
    setError("");
    setModalAbierto(true);
  };

  const abrirEdicion = (cliente) => {
    setClienteEditando(cliente);
    setFormulario({
      nombre: cliente.nombre,
      apellidos: cliente.apellidos,
      correo: cliente.correo,
      telefono: cliente.telefono || "",
      activo: cliente.activo,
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

  const guardarCliente = async (e) => {
    e.preventDefault();
    setGuardando(true);
    setError("");

    try {
      if (clienteEditando) {
        await api.put(`clientes/${clienteEditando.id}/`, formulario);
      } else {
        await api.post("clientes/", formulario);
      }

      setModalAbierto(false);
      await cargarClientes();
    } catch (err) {
      console.error(err);
      const datos = err.response?.data;

      if (datos && typeof datos === "object") {
        setError(
          Object.entries(datos)
            .map(([campo, mensajes]) =>
              `${campo}: ${Array.isArray(mensajes) ? mensajes.join(", ") : mensajes}`
            )
            .join(" | ")
        );
      } else {
        setError("No fue posible guardar el cliente.");
      }
    } finally {
      setGuardando(false);
    }
  };

  const cambiarEstado = async (cliente) => {
    try {
      await api.patch(`clientes/${cliente.id}/`, {
        activo: !cliente.activo,
      });
      await cargarClientes();
    } catch (err) {
      console.error(err);
      alert("No fue posible cambiar el estado del cliente.");
    }
  };

  const eliminarCliente = async (cliente) => {
    const confirmar = window.confirm(
      `¿Seguro que deseas eliminar a ${cliente.nombre} ${cliente.apellidos}?`
    );

    if (!confirmar) return;

    try {
      await api.delete(`clientes/${cliente.id}/`);
      await cargarClientes();
    } catch (err) {
      console.error(err);
      alert(
        err.response?.data?.detail ||
        "No fue posible eliminar el cliente. Puede tener cotizaciones o pedidos relacionados."
      );
    }
  };

  return (
    <div className="page-container">
      <div className="page-heading">
        <div>
          <h1>Clientes</h1>
          <p>Administra la información de tus clientes.</p>
        </div>

        <button className="primary-button" onClick={abrirNuevo}>
          <Plus size={18} />
          Nuevo cliente
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <Users size={22} />
          </div>
          <div>
            <span>Total de clientes</span>
            <strong>{clientes.length}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <CheckCircle size={22} />
          </div>
          <div>
            <span>Activos</span>
            <strong>{activos}</strong>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <XCircle size={22} />
          </div>
          <div>
            <span>Inactivos</span>
            <strong>{inactivos}</strong>
          </div>
        </div>
      </div>

      <div className="content-card">
        <div className="table-toolbar">
          <div>
            <h2>Listado de clientes</h2>
            <p>{clientesFiltrados.length} registros</p>
          </div>

          <div className="search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Buscar cliente..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
        </div>

        {error && !modalAbierto && (
          <div className="error-message">{error}</div>
        )}

        {cargando ? (
          <p className="empty-message">Cargando clientes...</p>
        ) : clientesFiltrados.length === 0 ? (
          <p className="empty-message">No se encontraron clientes.</p>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Correo</th>
                  <th>Teléfono</th>
                  <th>Estado</th>
                  <th>Fecha de registro</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {clientesFiltrados.map((cliente) => (
                  <tr key={cliente.id}>
                    <td>
                      <strong>
                        {cliente.nombre} {cliente.apellidos}
                      </strong>
                    </td>
                    <td>{cliente.correo}</td>
                    <td>{cliente.telefono || "Sin teléfono"}</td>
                    <td>
                      <span
                        className={`status-badge ${
                          cliente.activo ? "available" : "unavailable"
                        }`}
                      >
                        {cliente.activo ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td>
                      {cliente.creado_en
                        ? new Date(cliente.creado_en).toLocaleDateString("es-MX")
                        : "—"}
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="icon-button"
                          title="Editar"
                          onClick={() => abrirEdicion(cliente)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className="icon-button"
                          title={cliente.activo ? "Desactivar" : "Activar"}
                          onClick={() => cambiarEstado(cliente)}
                        >
                          {cliente.activo ? (
                            <XCircle size={17} />
                          ) : (
                            <CheckCircle size={17} />
                          )}
                        </button>

                        <button
                          className="icon-button danger"
                          title="Eliminar"
                          onClick={() => eliminarCliente(cliente)}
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
                  {clienteEditando ? "Editar cliente" : "Nuevo cliente"}
                </h2>
                <p>Completa la información del cliente.</p>
              </div>

              <button
                className="icon-button"
                onClick={() => setModalAbierto(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={guardarCliente}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Nombre *</label>
                  <input
                    name="nombre"
                    value={formulario.nombre}
                    onChange={cambiarCampo}
                    required
                    maxLength={100}
                  />
                </div>

                <div className="form-group">
                  <label>Apellidos *</label>
                  <input
                    name="apellidos"
                    value={formulario.apellidos}
                    onChange={cambiarCampo}
                    required
                    maxLength={100}
                  />
                </div>

                <div className="form-group full-width">
                  <label>Correo electrónico *</label>
                  <input
                    type="email"
                    name="correo"
                    value={formulario.correo}
                    onChange={cambiarCampo}
                    required
                  />
                </div>

                <div className="form-group full-width">
                  <label>Teléfono</label>
                  <input
                    name="telefono"
                    value={formulario.telefono}
                    onChange={cambiarCampo}
                  />
                </div>

                <div className="form-group full-width checkbox-group">
                  <label>
                    <input
                      type="checkbox"
                      name="activo"
                      checked={formulario.activo}
                      onChange={cambiarCampo}
                    />
                    Cliente activo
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
                  {guardando ? "Guardando..." : "Guardar cliente"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Clientes;
