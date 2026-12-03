
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Package, CheckCircle, XCircle, Pencil, Trash2, X } from "lucide-react";
import api from "../services/api";

const categorias = [
  { value: "photocards", label: "Photocards" },
  { value: "albumes", label: "Álbumes" },
  { value: "merch", label: "Mercancía" },
  { value: "otros", label: "Otros" },
];

const formularioInicial = {
  nombre: "",
  descripcion: "",
  categoria: "photocards",
  disponible: true,
};

function Productos() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState("todos");
  const [modal, setModal] = useState(false);
  const [productoEditar, setProductoEditar] = useState(null);
  const [formulario, setFormulario] = useState(formularioInicial);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const cargarProductos = async () => {
    try {
      setCargando(true);
      const respuesta = await api.get("productos/");
      setProductos(respuesta.data);
      setError("");
    } catch {
      setError("No fue posible cargar los productos.");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarProductos();
  }, []);

  const productosFiltrados = useMemo(() => {
    return productos.filter((producto) => {
      const coincideBusqueda =
        producto.nombre.toLowerCase().includes(busqueda.toLowerCase());

      const coincideCategoria =
        filtro === "todos" || producto.categoria === filtro;

      return coincideBusqueda && coincideCategoria;
    });
  }, [productos, busqueda, filtro]);

  const abrirNuevo = () => {
    setProductoEditar(null);
    setFormulario(formularioInicial);
    setError("");
    setModal(true);
  };

  const abrirEditar = (producto) => {
    setProductoEditar(producto);
    setFormulario({
      nombre: producto.nombre,
      descripcion: producto.descripcion || "",
      categoria: producto.categoria,
      disponible: producto.disponible,
    });
    setError("");
    setModal(true);
  };

  const cerrarModal = () => {
    setModal(false);
    setProductoEditar(null);
    setFormulario(formularioInicial);
    setError("");
  };

  const guardarProducto = async (e) => {
    e.preventDefault();

    try {
      setGuardando(true);
      setError("");

      if (productoEditar) {
        await api.put(`productos/${productoEditar.id}/`, formulario);
      } else {
        await api.post("productos/", formulario);
      }

      cerrarModal();
      await cargarProductos();
    } catch (err) {
      const datos = err.response?.data;
      setError(
        datos
          ? Object.values(datos).flat().join(" ")
          : "No fue posible guardar el producto."
      );
    } finally {
      setGuardando(false);
    }
  };

  const cambiarDisponibilidad = async (producto) => {
    try {
      await api.patch(`productos/${producto.id}/`, {
        disponible: !producto.disponible,
      });
      await cargarProductos();
    } catch {
      setError("No fue posible actualizar la disponibilidad.");
    }
  };

  const eliminarProducto = async (producto) => {
    const confirmar = window.confirm(
      `¿Seguro que deseas eliminar "${producto.nombre}"?`
    );

    if (!confirmar) return;

    try {
      await api.delete(`productos/${producto.id}/`);
      await cargarProductos();
    } catch (err) {
      const datos = err.response?.data;
      setError(
        datos
          ? Object.values(datos).flat().join(" ")
          : "No fue posible eliminar el producto."
      );
    }
  };

  const total = productos.length;
  const disponibles = productos.filter((p) => p.disponible).length;
  const desactivados = total - disponibles;

  return (
    <section className="productos-page">
      <div className="productos-heading">
        <div>
          <span className="productos-eyebrow">INVENTARIO</span>
          <h1>Productos</h1>
          <p>Administra los artículos de Lovely GO.</p>
        </div>

        <button className="btn-primary" onClick={abrirNuevo}>
          <Plus size={18} />
          Nuevo producto
        </button>
      </div>

      <div className="productos-stats">
        <div className="producto-stat">
          <Package />
          <div>
            <span>Total de productos</span>
            <strong>{total}</strong>
          </div>
        </div>

        <div className="producto-stat">
          <CheckCircle />
          <div>
            <span>Disponibles</span>
            <strong>{disponibles}</strong>
          </div>
        </div>

        <div className="producto-stat">
          <XCircle />
          <div>
            <span>Desactivados</span>
            <strong>{desactivados}</strong>
          </div>
        </div>
      </div>

      <div className="productos-toolbar">
        <div className="productos-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Buscar producto..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
          <option value="todos">Todas las categorías</option>
          {categorias.map((categoria) => (
            <option key={categoria.value} value={categoria.value}>
              {categoria.label}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="productos-error">{error}</div>}

      <div className="productos-table-card">
        <div className="productos-table-heading">
          <h2>Listado de productos</h2>
          <span>{productosFiltrados.length} registros</span>
        </div>

        {cargando ? (
          <p className="productos-message">Cargando productos...</p>
        ) : productosFiltrados.length === 0 ? (
          <p className="productos-message">No se encontraron productos.</p>
        ) : (
          <div className="table-scroll">
            <table className="productos-table">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Categoría</th>
                  <th>Disponibilidad</th>
                  <th>Fecha de registro</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {productosFiltrados.map((producto) => (
                  <tr key={producto.id}>
                    <td>
                      <strong>{producto.nombre}</strong>
                      <small>{producto.descripcion || "Sin descripción"}</small>
                    </td>

                    <td>
                      {categorias.find(
                        (c) => c.value === producto.categoria
                      )?.label || producto.categoria}
                    </td>

                    <td>
                      <span className={
                        producto.disponible
                          ? "status-available"
                          : "status-disabled"
                      }>
                        {producto.disponible ? "Disponible" : "Desactivado"}
                      </span>
                    </td>

                    <td>
                      {new Date(producto.creado_en).toLocaleDateString("es-MX")}
                    </td>

                    <td>
                      <div className="producto-actions">
                        <button title="Editar" onClick={() => abrirEditar(producto)}>
                          <Pencil size={17} />
                        </button>

                        <button
                          title={producto.disponible ? "Desactivar" : "Activar"}
                          onClick={() => cambiarDisponibilidad(producto)}
                        >
                          {producto.disponible ? (
                            <XCircle size={17} />
                          ) : (
                            <CheckCircle size={17} />
                          )}
                        </button>

                        <button
                          title="Eliminar"
                          onClick={() => eliminarProducto(producto)}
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

      {modal && (
        <div className="modal-overlay" onMouseDown={cerrarModal}>
          <div className="producto-modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="producto-modal-heading">
              <div>
                <h2>{productoEditar ? "Editar producto" : "Nuevo producto"}</h2>
                <p>Completa la información del artículo.</p>
              </div>
              <button type="button" onClick={cerrarModal}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={guardarProducto}>
              <label>
                Nombre del producto
                <input
                  required
                  maxLength={150}
                  value={formulario.nombre}
                  onChange={(e) =>
                    setFormulario({ ...formulario, nombre: e.target.value })
                  }
                  placeholder="Ej. Photocard Jake"
                />
              </label>

              <label>
                Descripción
                <textarea
                  value={formulario.descripcion}
                  onChange={(e) =>
                    setFormulario({ ...formulario, descripcion: e.target.value })
                  }
                  placeholder="Descripción del producto..."
                  rows={3}
                />
              </label>

              <label>
                Categoría
                <select
                  value={formulario.categoria}
                  onChange={(e) =>
                    setFormulario({ ...formulario, categoria: e.target.value })
                  }
                >
                  {categorias.map((categoria) => (
                    <option key={categoria.value} value={categoria.value}>
                      {categoria.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="producto-checkbox">
                <input
                  type="checkbox"
                  checked={formulario.disponible}
                  onChange={(e) =>
                    setFormulario({
                      ...formulario,
                      disponible: e.target.checked,
                    })
                  }
                />
                Producto disponible
              </label>

              {error && <div className="productos-error">{error}</div>}

              <div className="producto-modal-actions">
                <button type="button" className="btn-secondary" onClick={cerrarModal}>
                  Cancelar
                </button>
                <button type="submit" className="btn-primary" disabled={guardando}>
                  {guardando ? "Guardando..." : "Guardar producto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default Productos;
