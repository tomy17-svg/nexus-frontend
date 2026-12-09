import React, { useMemo, useState } from 'react';
import { http } from '../services/http';
import { Link } from 'react-router-dom';
import { juegoService } from '../services/juegoService';
import { usuarioService } from '../services/usuarioService';
import { pedidoService } from '../services/pedidoService';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Cargando, ErrorApi } from '../components/Estado';
import PerfilCampos, { perfilVacio } from '../components/PerfilCampos';
import { correoValido, claveValida, runValido, stockCriticoActivo, perfilValido } from '../utils/validaciones';
import { formatoFecha } from '../utils/format';

const FORM_VACIO = { codigo: '', stockCritico: 5, nombre: '', categoria: '', precio: '', descuento: 0, stock: 10, imagen: '', descripcion: '' };

function Kpi({ color, titulo, valor, detalle, testid }) {
  return (
    <div className="col-md-3">
      <div className={`card bg-${color} ${color === 'warning' ? 'text-dark' : 'text-white'} p-4 h-100 shadow rounded-4`}>
        <h6>{titulo}</h6>
        <h1 className="fw-bold my-2" data-testid={testid}>{valor}</h1>
        <small>{detalle}</small>
      </div>
    </div>
  );
}

/** Mensaje de error del backend + detalle por campo (validaciones). */
function mensajeDe(err) {
  const detalles = err.details ? Object.values(err.details).join(' ') : '';
  return `${err.message}${detalles ? ` ${detalles}` : ''}`;
}

function AdminJuegos({ juegos, recargar }) {
  const { notificar } = useToast();
  const [form, setForm] = useState(FORM_VACIO);
  const [editandoId, setEditandoId] = useState(null);
  const [soloCriticos, setSoloCriticos] = useState(false);
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const categorias = useMemo(() => [...new Set(juegos.map((j) => j.categoria).filter(Boolean))], [juegos]);
  const lista = soloCriticos ? juegos.filter((j) => stockCriticoActivo(j.stock, j.stockCritico)) : juegos;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if(form.codigo.trim().length<3 || !form.nombre.trim() || !form.categoria || form.precio==='' || !Number.isFinite(Number(form.precio)) || Number(form.precio)<0 || form.stock==='' || !Number.isInteger(Number(form.stock)) || Number(form.stock)<0 || (form.stockCritico!=='' && (!Number.isInteger(Number(form.stockCritico)) || Number(form.stockCritico)<0))) {setError({message:'Revisa código, nombre, categoría, precio y cantidades enteras de stock.'});return;}
    setGuardando(true);
    try {
      if (editandoId) {
        await juegoService.actualizar(editandoId, form);
        notificar('Juego actualizado correctamente.');
      } else {
        await juegoService.crear(form);
        notificar('Juego creado correctamente.');
      }
      setForm(FORM_VACIO);
      setEditandoId(null);
      recargar();
    } catch (err) {
      setError(err);
    } finally {
      setGuardando(false);
    }
  };

  const iniciarEdicion = (j) => {
    setEditandoId(j.id);
    setError(null);
    setForm({
      nombre: j.nombre, codigo: j.codigo, stockCritico: j.stockCritico ?? '',
      categoria: j.categoria,
      precio: j.precio,
      descuento: j.descuento,
      stock: j.stock,
      imagen: j.imagen,
      descripcion: j.descripcion,
    });
  };

  const cancelar = () => {
    setEditandoId(null);
    setForm(FORM_VACIO);
    setError(null);
  };

  const handleEliminar = async (j) => {
    if (!window.confirm(`¿Eliminar "${j.nombre}" permanentemente?`)) return;
    try {
      await juegoService.eliminar(j.id);
      notificar('Juego eliminado.');
      recargar();
    } catch (err) {
      notificar(err.message, 'danger'); // p. ej. 409: tiene pedidos asociados
    }
  };

  const set = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  return (
    <div className="row g-4">
      <div className="col-lg-4">
        <div className="card bg-dark text-light border-secondary border-opacity-25 p-4 rounded-4 shadow">
          <h5 className="fw-bold mb-3">{editandoId ? 'Editar Juego' : 'Registrar Nuevo Juego'}</h5>
          {error && <div className="alert alert-danger py-2 small" role="alert" data-testid="admin-error">{mensajeDe(error)}</div>}
          <form onSubmit={handleSubmit}>
            <div className="mb-3"><label htmlFor="codigo-juego">Código de producto</label><input id="codigo-juego" required minLength={3} className="form-control bg-black text-light" value={form.codigo} onChange={set("codigo")} /></div>
            <div className="mb-3"><label htmlFor="stock-critico">Stock crítico</label><input id="stock-critico" type="number" min="0" step="1" className="form-control bg-black text-light" value={form.stockCritico} onChange={set("stockCritico")} /></div>
            <div className="mb-3">
              <label htmlFor="juego-nombre" className="form-label small text-secondary">Nombre</label>
              <input type="text" id="juego-nombre" aria-label="Nombre del producto" maxLength={100} className="form-control bg-black text-light border-secondary" value={form.nombre} onChange={set('nombre')} required />
            </div>
            <div className="mb-3">
              <label htmlFor="juego-categoria" className="form-label small text-secondary">Categoría</label>
              <select id="juego-categoria" aria-label="Categoría del producto" className="form-select bg-black text-light border-secondary" value={form.categoria} onChange={set("categoria")} required><option value="">Selecciona categoría</option>{[...new Set([...categorias,"Acción","Aventura","Deportes","Estrategia","RPG","Simulación"])].map(c=><option key={c}>{c}</option>)}</select>
            </div>
            <div className="row g-2 mb-3">
              <div className="col-4">
                <label htmlFor="juego-precio" className="form-label small text-secondary">Precio (USD)</label>
                <input type="number" step="0.01" min="0" id="juego-precio" aria-label="Precio del producto" className="form-control bg-black text-light border-secondary" value={form.precio} onChange={set('precio')} required />
              </div>
              <div className="col-4">
                <label htmlFor="juego-descuento" className="form-label small text-secondary">Desc. (%)</label>
                <input type="number" min="0" max="100" id="juego-descuento" aria-label="Descuento del producto" className="form-control bg-black text-light border-secondary" value={form.descuento} onChange={set('descuento')} />
              </div>
              <div className="col-4">
                <label htmlFor="juego-stock" className="form-label small text-secondary">Stock</label>
                <input type="number" min="0" id="juego-stock" aria-label="Stock del producto" className="form-control bg-black text-light border-secondary" value={form.stock} onChange={set('stock')} required />
              </div>
            </div>
            <div className="mb-3">
              <label htmlFor="juego-imagen" className="form-label small text-secondary">URL de la imagen</label>
              <input type="url" id="juego-imagen" aria-label="Imagen del producto" className="form-control bg-black text-light border-secondary" value={form.imagen} onChange={set('imagen')} />
            </div>
            <div className="mb-3">
              <label htmlFor="juego-descripcion" className="form-label small text-secondary">Descripción</label>
              <textarea rows="3" maxLength="500" id="juego-descripcion" aria-label="Descripción del producto" className="form-control bg-black text-light border-secondary" value={form.descripcion} onChange={set('descripcion')} />
            </div>
            <div className="d-flex gap-2">
              <button type="submit" disabled={guardando} className="btn btn-primary fw-bold flex-grow-1">
                {guardando ? 'Guardando...' : editandoId ? 'Guardar cambios' : 'Crear juego'}
              </button>
              {editandoId && <button type="button" className="btn btn-outline-secondary" onClick={cancelar}>Cancelar</button>}
            </div>
          </form>
        </div>
      </div>

      <div className="col-lg-8">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="fw-bold m-0">Inventario</h5>
          <div className="form-check form-switch">
            <input className="form-check-input" type="checkbox" id="solo-criticos" checked={soloCriticos} onChange={(e) => setSoloCriticos(e.target.checked)} />
            <label className="form-check-label small" htmlFor="solo-criticos">Solo stock crítico</label>
          </div>
        </div>
        <div className="table-responsive bg-dark rounded-3 p-3 border border-secondary border-opacity-25 shadow">
          <table className="table table-dark align-middle mb-0">
            <thead><tr className="text-secondary small"><th>Juego</th><th>Categoría</th><th>Precio</th><th>Stock</th><th></th></tr></thead>
            <tbody>
              {lista.map((j) => (
                <tr key={j.id} data-testid="fila-juego">
                  <td className="fw-semibold">{j.nombre}</td>
                  <td className="small text-secondary">{j.categoria}</td>
                  <td>
                    ${j.precioFinal.toFixed(2)}
                    {j.oferta && <span className="badge bg-danger ms-2">-{j.descuento}%</span>}
                  </td>
                  <td>
                    <span className={`badge ${stockCriticoActivo(j.stock, j.stockCritico) ? 'bg-danger' : 'bg-success'}`}>{j.stock}</span>
                  </td>
                  <td className="text-end text-nowrap">
                    <button type="button" className="btn btn-outline-info btn-sm me-1" onClick={() => iniciarEdicion(j)} aria-label={`Editar ${j.nombre}`}>Editar</button>
                    <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => handleEliminar(j)} aria-label={`Eliminar ${j.nombre}`}>Eliminar</button>
                  </td>
                </tr>
              ))}
              {lista.length === 0 && <tr><td colSpan="5" className="text-center text-secondary py-4">Sin resultados.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function AdminUsuarios({ usuarios, recargar }) {
  const { usuario: yo } = useAuth();
  const { notificar } = useToast();

  const [edicion,setEdicion]=useState(null);
  const [errorForm,setErrorForm]=useState('');
  const [ocupado,setOcupado]=useState(false);
  const abrir=u=>{setErrorForm('');setEdicion(u?{...perfilVacio,...u}:{...perfilVacio,nombre:'',email:'',password:'',rol:'CLIENTE',activo:true});};
  const enviar=async e=>{e.preventDefault();setErrorForm('');if(!perfilValido(edicion)||(!edicion.id&&!claveValida(edicion.password))){setErrorForm('Revisa RUN, correo y contraseña.');return;}setOcupado(true);try{const datos={...edicion,fechaNacimiento:edicion.fechaNacimiento||null};if(edicion.id) await usuarioService.actualizar(edicion.id,datos);else await usuarioService.crear(datos);setEdicion(null);recargar();notificar('Usuario guardado.');}catch(err){setErrorForm(mensajeDe(err));recargar();}finally{setOcupado(false);}};
  const guardar = async (u, cambios) => {
    if(!perfilValido(u)){abrir({...u,...cambios});setErrorForm('Completa el perfil de este usuario antes de guardar el cambio.');return;}
    try {
      await usuarioService.actualizar(u.id, {
        ...u,
        ...cambios,
      });
      notificar('Usuario actualizado.');
      recargar();
    } catch (err) {
      notificar(err.message, 'danger');
    }
  };

  const eliminar = async (u) => {
    if (!window.confirm(`¿Eliminar al usuario ${u.email}?`)) return;
    try {
      await usuarioService.eliminar(u.id);
      notificar('Usuario eliminado.');
      recargar();
    } catch (err) {
      notificar(err.message, 'danger');
    }
  };

  return (
    <section><button type="button" className="btn btn-primary mb-3" onClick={()=>abrir(null)}>Nuevo usuario</button>
    {edicion&&<form onSubmit={enviar} className="card bg-dark text-light p-4 mb-4"><h5>{edicion.id?'Editar usuario':'Crear usuario'}</h5>{errorForm&&<div role="alert" className="alert alert-danger">{errorForm}</div>}<label htmlFor="admin-nombre">Nombre</label><input id="admin-nombre" autoComplete="given-name" required maxLength={50} value={edicion.nombre} className="form-control bg-black text-light mb-3" onChange={e=>setEdicion({...edicion,nombre:e.target.value})}/><label htmlFor="admin-email">Correo</label><input id="admin-email" autoComplete="email" required type="email" maxLength={100} value={edicion.email} className="form-control bg-black text-light mb-3" onChange={e=>setEdicion({...edicion,email:e.target.value})}/>{!edicion.id&&<><label htmlFor="admin-clave">Contraseña</label><input id="admin-clave" autoComplete="new-password" required type="password" minLength={4} maxLength={10} className="form-control bg-black text-light mb-3" value={edicion.password} onChange={e=>setEdicion({...edicion,password:e.target.value})}/></>}<PerfilCampos datos={edicion} setDatos={setEdicion}/><label htmlFor="admin-rol">Rol</label><select id="admin-rol" className="form-select mb-3" value={edicion.rol} onChange={e=>setEdicion({...edicion,rol:e.target.value})} disabled={edicion.id===yo.id}>{['CLIENTE','VENDEDOR','ADMIN'].map(r=><option key={r}>{r}</option>)}</select><div className="d-flex gap-2"><button disabled={ocupado} className="btn btn-success">Guardar usuario</button><button type="button" className="btn btn-secondary" onClick={()=>setEdicion(null)}>Cancelar</button></div></form>}
    <div className="table-responsive bg-dark rounded-3 p-3 border border-secondary border-opacity-25 shadow">
      <table className="table table-dark align-middle mb-0">
        <thead><tr className="text-secondary small"><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th></th></tr></thead>
        <tbody>
          {usuarios.map((u) => {
            const esYo = u.id === yo.id;
            return (
              <tr key={u.id} data-testid="fila-usuario">
                <td>{u.nombre} {esYo && <span className="badge bg-info text-dark ms-1">tú</span>}</td>
                <td className="small text-secondary">{u.email}</td>
                <td>
                  <select className="form-select form-select-sm bg-black text-light border-secondary" style={{ width: '130px' }} value={u.rol} disabled={esYo} aria-label={`Rol de ${u.email}`} onChange={(e) => guardar(u, { rol: e.target.value })}>
                    <option value="VENDEDOR">VENDEDOR</option>
                    <option value="CLIENTE">CLIENTE</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </td>
                <td>
                  <div className="form-check form-switch">
                    <input className="form-check-input" type="checkbox" checked={Boolean(u.activo)} disabled={esYo} aria-label={`Activo ${u.email}`} onChange={(e) => guardar(u, { activo: e.target.checked })} />
                  </div>
                </td>
                <td className="text-end">
                  <button type="button" className="btn btn-outline-info btn-sm me-2" onClick={()=>abrir(u)}>Editar</button><button type="button" className="btn btn-outline-danger btn-sm" disabled={esYo} onClick={() => eliminar(u)}>Eliminar</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div></section>
  );
}

function AdminPedidos({ pedidos, recargar, recargarJuegos }) {
  const { notificar } = useToast();

  const anular = async (p) => {
    if (!window.confirm(`¿Anular el pedido #${p.id}? Se devolverá el stock y se eliminarán sus licencias.`)) return;
    try {
      await pedidoService.anular(p.id);
      notificar(`Pedido #${p.id} anulado.`);
      recargar();
      recargarJuegos();
    } catch (err) {
      notificar(err.message, 'danger');
    }
  };

  return (
    <div className="table-responsive bg-dark rounded-3 p-3 border border-secondary border-opacity-25 shadow">
      <table className="table table-dark align-middle mb-0">
        <thead><tr className="text-secondary small"><th>N°</th><th>Cliente</th><th>Fecha</th><th>Total</th><th>Estado</th><th></th></tr></thead>
        <tbody>
          {pedidos.map((p) => (
            <tr key={p.id} data-testid="fila-pedido-admin">
              <td>#{p.id}</td>
              <td>{p.nombreCliente}<div className="small text-secondary">{p.emailCliente}</div></td>
              <td className="small">{formatoFecha(p.fechaPedido)}</td>
              <td className="fw-bold text-info">${Number(p.total).toFixed(2)}</td>
              <td><span className="badge bg-success">{p.estado}</span></td>
              <td className="text-end text-nowrap">
                <Link to={`/boleta/${p.id}`} className="btn btn-outline-info btn-sm me-1">Boleta</Link>
                <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => anular(p)}>Anular</button>
              </td>
            </tr>
          ))}
          {pedidos.length === 0 && <tr><td colSpan="6" className="text-center text-secondary py-4">Aún no hay pedidos.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function AdminContactos(){const datos=useApi(()=>http.get('/contactos'),[]);return <section><h5>Mensajes de soporte</h5><ErrorApi error={datos.error} onReintentar={datos.recargar}/>{datos.cargando&&<Cargando/>}{datos.data?.length===0&&<p>No hay mensajes.</p>}<div className="table-responsive"><table className="table table-dark"><thead><tr><th>Folio</th><th>Nombre</th><th>Correo</th><th>Comentario</th><th>Fecha</th></tr></thead><tbody>{datos.data?.map(m=><tr key={m.id}><td>{m.id}</td><td>{m.nombre}</td><td>{m.correo||'—'}</td><td style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{m.comentario}</td><td>{formatoFecha(m.fecha)}</td></tr>)}</tbody></table></div></section>}
export default function AdminDashboard() {
  const [tab, setTab] = useState('juegos');
  const juegos = useApi(() => juegoService.listar(), []);
  const usuarios = useApi(() => usuarioService.listar(), []);
  const pedidos = useApi(() => pedidoService.todos(), []);

  // Admite tanto respuestas como lista como envoltorios paginados sin inventar stock.
  const listaJuegos = Array.isArray(juegos.data)
    ? juegos.data
    : (Array.isArray(juegos.data?.content) ? juegos.data.content : []);
  const criticos = listaJuegos.filter((j) => stockCriticoActivo(j.stock, j.stockCritico)).length;
  const usuariosActivos = (usuarios.data ?? []).filter((u) => u.activo).length;
  const cargandoTodo = juegos.cargando && !juegos.data;
  const error = juegos.error || usuarios.error || pedidos.error;

  const TABS = [
    ['juegos', 'Juegos'],
    ['usuarios', 'Usuarios'],
    ['pedidos', 'Pedidos'],
    ['contactos', 'Soporte'],
  ];

  return (
    <div className="container-fluid px-lg-5 py-5 text-light">
      <div className="d-flex justify-content-between align-items-center mb-4 pb-2 border-bottom border-secondary border-opacity-25">
        <div>
          <h2 className="fw-bold m-0">Dashboard de Administración</h2>
          <small className="text-secondary">Juegos, usuarios y pedidos (solo rol ADMIN)</small>
        </div>
        <Link to="/" className="btn btn-outline-light btn-sm rounded-pill px-3">Ir a la Tienda</Link>
      </div>

      <ErrorApi error={error} onReintentar={() => { juegos.recargar(); usuarios.recargar(); pedidos.recargar(); }} />

      <div className="row g-4 mb-4">
        <Kpi color="primary" titulo="Compras / Órdenes" valor={(pedidos.data ?? []).length} detalle="Transacciones procesadas" testid="kpi-ordenes" />
        <Kpi color="success" titulo="Juegos en Catálogo" valor={listaJuegos.length} detalle="Inventario total" testid="kpi-juegos" />
        <Kpi color="danger" titulo="Stock crítico" valor={criticos} detalle="Requieren reposición" testid="kpi-criticos" />
        <Kpi color="warning" titulo="Usuarios Activos" valor={usuariosActivos} detalle="Cuentas habilitadas" testid="kpi-usuarios" />
      </div>

      <ul className="nav nav-pills mb-4 gap-2">
        {TABS.map(([clave, texto]) => (
          <li className="nav-item" key={clave}>
            <button type="button" className={`nav-link ${tab === clave ? 'active' : 'text-light border border-secondary'}`} onClick={() => setTab(clave)}>
              {texto}
            </button>
          </li>
        ))}
      </ul>

      {cargandoTodo && <Cargando texto="Cargando panel..." />}
      {!cargandoTodo && tab === 'juegos' && <AdminJuegos juegos={listaJuegos} recargar={juegos.recargar} />}
      {tab === 'usuarios' && usuarios.data && <AdminUsuarios usuarios={usuarios.data} recargar={usuarios.recargar} />}
      {tab === 'contactos' && <AdminContactos />}
      {tab === 'pedidos' && pedidos.data && <AdminPedidos pedidos={pedidos.data} recargar={pedidos.recargar} recargarJuegos={juegos.recargar} />}
    </div>
  );
}
