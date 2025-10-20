import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'Jaircho2609';

// Configurar pool de conexiones a PostgreSQL
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'comercio_computadores',
  password: process.env.DB_PASSWORD || 'Jaircho2609',
  port: parseInt(process.env.DB_PORT || '5432'),
});

// Middleware
app.use(cors());
app.use(express.json());

// Interfaces
interface Usuario {
  id: number;
  nombre: string;
  email: string;
  telefono?: string;
  direccion?: string;
}

interface RegistroRequest {
  nombre: string;
  email: string;
  contraseña: string;
  telefono?: string;
  direccion?: string;
}

interface LoginRequest {
  email: string;
  contraseña: string;
}

// RUTAS DE AUTENTICACIÓN

// Registro de usuario
app.post('/api/auth/registro', async (req: Request, res: Response) => {
  try {
    const { nombre, email, contraseña, telefono, direccion }: RegistroRequest = req.body;

    // Validar que todos los campos requeridos estén presentes
    if (!nombre || !email || !contraseña) {
      res.status(400).json({ error: 'Nombre, email y contraseña son requeridos' });
      return;
    }

    // Verificar si el email ya existe
    const usuarioExistente = await pool.query(
      'SELECT * FROM usuarios WHERE email = $1',
      [email]
    );

    if (usuarioExistente.rows.length > 0) {
      res.status(400).json({ error: 'El email ya está registrado' });
      return;
    }

    // Encriptar contraseña
    const contraseñaEncriptada = await bcrypt.hash(contraseña, 10);

    // Insertar nuevo usuario
    const resultado = await pool.query(
      'INSERT INTO usuarios (nombre, email, contraseña, telefono, direccion) VALUES ($1, $2, $3, $4, $5) RETURNING id, nombre, email, telefono, direccion',
      [nombre, email, contraseñaEncriptada, telefono || null, direccion || null]
    );

    res.status(201).json({
      mensaje: 'Usuario registrado exitosamente',
      usuario: resultado.rows[0],
    });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ error: 'Error al registrar el usuario' });
  }
});

// Inicio de sesión
app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, contraseña }: LoginRequest = req.body;

    if (!email || !contraseña) {
      res.status(400).json({ error: 'Email y contraseña son requeridos' });
      return;
    }

    // Buscar usuario por email
    const resultado = await pool.query(
      'SELECT * FROM usuarios WHERE email = $1',
      [email]
    );

    if (resultado.rows.length === 0) {
      res.status(401).json({ error: 'Credenciales inválidas' });
      return;
    }

    const usuario = resultado.rows[0];

    // Verificar contraseña
    const contraseñaValida = await bcrypt.compare(contraseña, usuario.contraseña);

    if (!contraseñaValida) {
      res.status(401).json({ error: 'Credenciales inválidas' });
      return;
    }

    // Generar token JWT
    const token = jwt.sign(
      { id: usuario.id, email: usuario.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      mensaje: 'Sesión iniciada exitosamente',
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
      },
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'Error al iniciar sesión' });
  }
});

// Obtener perfil del usuario (requiere autenticación)
app.get('/api/usuarios/perfil', verificarToken, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).usuarioId;

    const resultado = await pool.query(
      'SELECT id, nombre, email, telefono, direccion, fecha_registro FROM usuarios WHERE id = $1',
      [userId]
    );

    if (resultado.rows.length === 0) {
      res.status(404).json({ error: 'Usuario no encontrado' });
      return;
    }

    res.json(resultado.rows[0]);
  } catch (error) {
    console.error('Error al obtener perfil:', error);
    res.status(500).json({ error: 'Error al obtener el perfil' });
  }
});

// Middleware para verificar token JWT
function verificarToken(req: Request, res: Response, next: Function) {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'Token no proporcionado' });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    (req as any).usuarioId = decoded.id;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Token inválido' });
  }
}

// Ruta para obtener computadores
app.get('/api/computadores', async (req: Request, res: Response) => {
  try {
    const resultado = await pool.query('SELECT * FROM computadores WHERE stock > 0');
    res.json(resultado.rows);
  } catch (error) {
    console.error('Error al obtener computadores:', error);
    res.status(500).json({ error: 'Error al obtener los computadores' });
  }
});

app.post('/api/ordenes', verificarToken, async (req: Request, res: Response) => {
  try {
    const usuarioId = (req as any).usuarioId;
    const { items, precio_total } = req.body;

    if (!items || items.length === 0) {
      res.status(400).json({ error: 'Carrito vacío' });
      return;
    }

    // Guardar orden
    const ordenResult = await pool.query(
      'INSERT INTO ordenes (usuario_id, precio_total) VALUES ($1, $2) RETURNING id',
      [usuarioId, precio_total]
    );

    const ordenId = ordenResult.rows[0].id;

    // Guardar items de la orden
    for (const item of items) {
      await pool.query(
        'INSERT INTO ordenes (usuario_id, computador_id, cantidad, precio_total) VALUES ($1, $2, $3, $4)',
        [usuarioId, item.computador_id, item.cantidad, item.precio_total]
      );
    }

    res.status(201).json({
      mensaje: 'Orden creada exitosamente',
      ordenId,
    });
  } catch (error) {
    console.error('Error al crear orden:', error);
    res.status(500).json({ error: 'Error al crear la orden' });
  }
});

app.get('/api/ordenes/mis-ordenes', verificarToken, async (req: Request, res: Response) => {
  try {
    const usuarioId = (req as any).usuarioId;

    const resultado = await pool.query(
      `SELECT o.*, c.nombre, c.precio FROM ordenes o
       JOIN computadores c ON o.computador_id = c.id
       WHERE o.usuario_id = $1
       ORDER BY o.fecha_orden DESC`,
      [usuarioId]
    );

    res.json(resultado.rows);
  } catch (error) {
    console.error('Error al obtener órdenes:', error);
    res.status(500).json({ error: 'Error al obtener las órdenes' });
  }
});

// Búsqueda de computadores
app.get('/api/computadores/buscar', async (req: Request, res: Response) => {
  try {
    const { marca, precioMin, precioMax, busqueda } = req.query;

    let query = 'SELECT * FROM computadores WHERE stock > 0';
    const params: any[] = [];

    if (busqueda) {
      query += ` AND (nombre ILIKE $${params.length + 1} OR descripcion ILIKE $${params.length + 1})`;
      params.push(`%${busqueda}%`);
    }

    if (marca) {
      query += ` AND marca = $${params.length + 1}`;
      params.push(marca);
    }

    if (precioMin) {
      query += ` AND precio >= $${params.length + 1}`;
      params.push(precioMin);
    }

    if (precioMax) {
      query += ` AND precio <= $${params.length + 1}`;
      params.push(precioMax);
    }

    const resultado = await pool.query(query, params);
    res.json(resultado.rows);
  } catch (error) {
    console.error('Error en búsqueda:', error);
    res.status(500).json({ error: 'Error en la búsqueda' });
  }
});

app.get('/api/computadores', async (req: Request, res: Response) => {
  try {
    const resultado = await pool.query('SELECT * FROM computadores WHERE stock >= 0 ORDER BY fecha_registro DESC');
    res.json(resultado.rows);
  } catch (error) {
    console.error('Error al obtener computadores:', error);
    res.status(500).json({ error: 'Error al obtener los computadores' });
  }
});

// Obtener un computador por ID
app.get('/api/computadores/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const resultado = await pool.query('SELECT * FROM computadores WHERE id = $1', [id]);
    
    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'Computador no encontrado' });
    }
    
    res.json(resultado.rows[0]);
  } catch (error) {
    console.error('Error al obtener computador:', error);
    res.status(500).json({ error: 'Error al obtener el computador' });
  }
});

// Crear un nuevo computador (requiere autenticación)
app.post('/api/computadores', verificarToken, async (req: Request, res: Response) => {
  try {
    const { nombre, descripcion, marca, modelo, precio, procesador, ram, almacenamiento, pantalla, stock, imagen_url } = req.body;

    // Validar campos requeridos
    if (!nombre || !marca || !precio) {
      return res.status(400).json({ error: 'Nombre, marca y precio son requeridos' });
    }

    const resultado = await pool.query(
      'INSERT INTO computadores (nombre, descripcion, marca, modelo, precio, procesador, ram, almacenamiento, pantalla, stock, imagen_url) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *',
      [nombre, descripcion || null, marca, modelo || null, precio, procesador || null, ram || null, almacenamiento || null, pantalla || null, stock || 0, imagen_url || null]
    );

    res.status(201).json({
      mensaje: 'Computador agregado exitosamente',
      computador: resultado.rows[0]
    });
  } catch (error) {
    console.error('Error al crear computador:', error);
    res.status(500).json({ error: 'Error al crear el computador' });
  }
});

// Actualizar un computador (requiere autenticación)
app.put('/api/computadores/:id', verificarToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion, marca, modelo, precio, procesador, ram, almacenamiento, pantalla, stock, imagen_url } = req.body;

    const resultado = await pool.query(
      'UPDATE computadores SET nombre = $1, descripcion = $2, marca = $3, modelo = $4, precio = $5, procesador = $6, ram = $7, almacenamiento = $8, pantalla = $9, stock = $10, imagen_url = $11 WHERE id = $12 RETURNING *',
      [nombre, descripcion, marca, modelo, precio, procesador, ram, almacenamiento, pantalla, stock, imagen_url, id]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'Computador no encontrado' });
    }

    res.json({
      mensaje: 'Computador actualizado exitosamente',
      computador: resultado.rows[0]
    });
  } catch (error) {
    console.error('Error al actualizar computador:', error);
    res.status(500).json({ error: 'Error al actualizar el computador' });
  }
});

// Eliminar un computador (requiere autenticación)
app.delete('/api/computadores/:id', verificarToken, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const resultado = await pool.query('DELETE FROM computadores WHERE id = $1 RETURNING id', [id]);

    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'Computador no encontrado' });
    }

    res.json({ mensaje: 'Computador eliminado exitosamente' });
  } catch (error) {
    console.error('Error al eliminar computador:', error);
    res.status(500).json({ error: 'Error al eliminar el computador' });
  }
});

// Buscar computadores por filtros
app.get('/api/computadores/buscar', async (req: Request, res: Response) => {
  try {
    const { marca, precioMin, precioMax, busqueda } = req.query;

    let query = 'SELECT * FROM computadores WHERE stock > 0';
    const params: any[] = [];

    if (busqueda) {
      query += ` AND (nombre ILIKE $${params.length + 1} OR descripcion ILIKE $${params.length + 1} OR marca ILIKE $${params.length + 1})`;
      params.push(`%${busqueda}%`);
    }

    if (marca) {
      query += ` AND marca = $${params.length + 1}`;
      params.push(marca);
    }

    if (precioMin) {
      query += ` AND precio >= $${params.length + 1}`;
      params.push(precioMin);
    }

    if (precioMax) {
      query += ` AND precio <= $${params.length + 1}`;
      params.push(precioMax);
    }

    query += ' ORDER BY fecha_registro DESC';

    const resultado = await pool.query(query, params);
    res.json(resultado.rows);
  } catch (error) {
    console.error('Error en búsqueda:', error);
    res.status(500).json({ error: 'Error en la búsqueda' });
  }
});


// Iniciar servidor
app.listen(PORT, () => {
  console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});