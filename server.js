const express = require('express');
const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ===============================
// DATABASE
// ===============================

const dataDir = path.join(__dirname, 'data');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'rc_content_os.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {

  db.run(`
    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      company TEXT,
      contact TEXT,
      phone TEXT,
      email TEXT,
      social TEXT,
      services TEXT,
      active_project TEXT,
      responsible TEXT,
      status TEXT DEFAULT 'Activo',
      notes TEXT,
      start_date TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      client_id INTEGER,
      project_id INTEGER,
      responsible TEXT,
      type TEXT,
      status TEXT DEFAULT 'Pendiente',
      priority TEXT DEFAULT 'Media',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      start_date TEXT,
      due_date TEXT,
      due_time TEXT,
      notes TEXT,
      completed_at TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      client_id INTEGER,
      responsible TEXT,
      start_date TEXT,
      end_date TEXT,
      status TEXT DEFAULT 'Activo',
      objective TEXT,
      description TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS productions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      client_id INTEGER,
      project_id INTEGER,
      type TEXT,
      date TEXT,
      time TEXT,
      location TEXT,
      responsible TEXT,
      pieces INTEGER DEFAULT 0,
      content_type TEXT,
      models TEXT,
      estimated_duration TEXT,
      notes TEXT,
      status TEXT DEFAULT 'Preproducción',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS contents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      client_id INTEGER,
      project_id INTEGER,
      platform TEXT,
      format TEXT,
      topic TEXT,
      objective TEXT,
      cta TEXT,
      publish_date TEXT,
      responsible TEXT,
      status TEXT DEFAULT 'Idea',
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      client_id INTEGER,
      project_id INTEGER,
      responsible TEXT,
      platform TEXT,
      objective TEXT,
      start_date TEXT,
      end_date TEXT,
      status TEXT DEFAULT 'Planificación',
      budget REAL DEFAULT 0,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS meetings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      client_id INTEGER,
      project_id INTEGER,
      responsible TEXT,
      date TEXT,
      time TEXT,
      location TEXT,
      notes TEXT,
      status TEXT DEFAULT 'Pendiente',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS deliveries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      client_id INTEGER,
      project_id INTEGER,
      responsible TEXT,
      date TEXT,
      time TEXT,
      status TEXT DEFAULT 'Pendiente',
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      type TEXT,
      client_id INTEGER,
      project_id INTEGER,
      date TEXT,
      time TEXT,
      location TEXT,
      responsible TEXT,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS activity_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_type TEXT,
      entity_id INTEGER,
      action TEXT,
      description TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // ===============================
  // USERS
  // ===============================

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      status TEXT DEFAULT 'Activo',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // ===============================
  // ROLES
  // ===============================

  db.run(`
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      status TEXT DEFAULT 'Activo',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // ===============================
  // PERMISSIONS
  // ===============================

  db.run(`
    CREATE TABLE IF NOT EXISTS permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // ===============================
  // USER ↔ ROLES
  // ===============================

  db.run(`
    CREATE TABLE IF NOT EXISTS user_roles (
      user_id INTEGER NOT NULL,
      role_id INTEGER NOT NULL,
      PRIMARY KEY (user_id, role_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (role_id) REFERENCES roles(id)
    )
  `);

  // ===============================
  // ROLE ↔ PERMISSIONS
  // ===============================

  db.run(`
  CREATE TABLE IF NOT EXISTS role_permissions (
    role_id INTEGER NOT NULL,
    permission_id INTEGER NOT NULL,
    PRIMARY KEY (role_id, permission_id),
    FOREIGN KEY (role_id) REFERENCES roles(id),
    FOREIGN KEY (permission_id) REFERENCES permissions(id)
  )
`);

db.run(`
  CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )
`);

});

// ===============================
// HELPERS
// ===============================

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({
        id: this.lastID,
        changes: this.changes
      });
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

async function history(entityType, entityId, action, description) {
  try {
    await run(
      `INSERT INTO activity_history
      (entity_type, entity_id, action, description)
      VALUES (?, ?, ?, ?)`,
      [entityType, entityId, action, description]
    );
  } catch (e) {
    console.error('History error:', e.message);
  }
}

// ===============================
// AUTH / PASSWORD HELPERS
// ===============================

const crypto = require('crypto');

function hashPassword(password) {
  return new Promise((resolve, reject) => {

    const salt = crypto.randomBytes(16).toString('hex');

    crypto.pbkdf2(
      password,
      salt,
      100000,
      64,
      'sha512',
      (err, derivedKey) => {

        if (err) {
          return reject(err);
        }

        resolve(`${salt}:${derivedKey.toString('hex')}`);
      }
    );
  });
}

function verifyPassword(password, storedHash) {
  return new Promise((resolve, reject) => {

    const parts = String(storedHash || '').split(':');

    if (parts.length !== 2) {
      return resolve(false);
    }

    const salt = parts[0];
    const originalHash = parts[1];

    crypto.pbkdf2(
      password,
      salt,
      100000,
      64,
      'sha512',
      (err, derivedKey) => {

        if (err) {
          return reject(err);
        }

        const newHash = derivedKey.toString('hex');

        resolve(
          crypto.timingSafeEqual(
            Buffer.from(originalHash, 'hex'),
            Buffer.from(newHash, 'hex')
          )
        );
      }
    );
  });
}

// =========================================================
// AUTENTICACIÓN Y SESIONES
// =========================================================

const SESSION_DAYS = 7;

function hashSessionToken(token) {
  return crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');
}

function getCookie(req, name) {

  const cookies = String(req.headers.cookie || '')
    .split(';')
    .map(cookie => cookie.trim());

  for (const cookie of cookies) {

    const separator = cookie.indexOf('=');

    if (separator === -1) continue;

    const key = cookie.slice(0, separator);
    const value = cookie.slice(separator + 1);

    if (key === name) {
      return decodeURIComponent(value);
    }
  }

  return null;
}

async function createSession(userId) {

  const token = crypto.randomBytes(32).toString('hex');

  const tokenHash = hashSessionToken(token);

  const expiresAt = new Date(
    Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  await run(`
    INSERT INTO sessions
    (user_id, token_hash, expires_at)
    VALUES (?, ?, ?)
  `, [
    userId,
    tokenHash,
    expiresAt
  ]);

  return {
    token,
    expiresAt
  };
}

async function getAuthenticatedUser(req) {

  const token = getCookie(req, 'rc_session');

  if (!token) {
    return null;
  }

  const tokenHash = hashSessionToken(token);

  const session = await get(`
    SELECT
      s.id AS session_id,
      s.user_id,
      s.expires_at,
      u.id,
      u.name,
      u.email,
      u.status
    FROM sessions s
    INNER JOIN users u
      ON u.id = s.user_id
    WHERE s.token_hash = ?
      AND s.expires_at > ?
      AND u.status = 'Activo'
  `, [
    tokenHash,
    new Date().toISOString()
  ]);

  if (!session) {
    return null;
  }

  return session;
}

// =========================================================
// AUTH
// =========================================================

// Iniciar sesión
app.post('/api/auth/login', async (req, res) => {

  try {

    const {
      email,
      password
    } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Correo y contraseña son obligatorios'
      });
    }

    const user = await get(`
      SELECT *
      FROM users
      WHERE email = ?
    `, [
      email.trim().toLowerCase()
    ]);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Correo o contraseña incorrectos'
      });
    }

    if (user.status !== 'Activo') {
      return res.status(403).json({
        success: false,
        error: 'Este usuario está inactivo'
      });
    }

    const validPassword = await verifyPassword(
      password,
      user.password_hash
    );

    if (!validPassword) {
      return res.status(401).json({
        success: false,
        error: 'Correo o contraseña incorrectos'
      });
    }

    // Limpiar sesiones vencidas
    await run(`
      DELETE FROM sessions
      WHERE expires_at <= ?
    `, [
      new Date().toISOString()
    ]);

    const session = await createSession(user.id);

    const isProduction =
      process.env.NODE_ENV === 'production';

    res.setHeader(
      'Set-Cookie',
      [
        `rc_session=${encodeURIComponent(session.token)}`,
        `Max-Age=${SESSION_DAYS * 24 * 60 * 60}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        isProduction ? 'Secure' : ''
      ].filter(Boolean).join('; ')
    );

    await history(
      'user',
      user.id,
      'login',
      `Inicio de sesión: ${user.name}`
    );

    res.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        status: user.status
      }
    });

  } catch (err) {

    console.error('Login error:', err);

    res.status(500).json({
      success: false,
      error: 'Error interno al iniciar sesión'
    });

  }

});


// Obtener usuario autenticado
app.get('/api/auth/me', async (req, res) => {

  try {

    const user = await getAuthenticatedUser(req);

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'No autenticado'
      });
    }

    const roles = await all(`
      SELECT
        r.id,
        r.name,
        r.description
      FROM roles r
      INNER JOIN user_roles ur
        ON ur.role_id = r.id
      WHERE ur.user_id = ?
      ORDER BY r.name COLLATE NOCASE ASC
    `, [
      user.user_id
    ]);

    const permissions = await all(`
      SELECT DISTINCT
        p.id,
        p.name,
        p.description
      FROM permissions p
      INNER JOIN role_permissions rp
        ON rp.permission_id = p.id
      INNER JOIN user_roles ur
        ON ur.role_id = rp.role_id
      WHERE ur.user_id = ?
      ORDER BY p.name COLLATE NOCASE ASC
    `, [
      user.user_id
    ]);

    res.json({
      success: true,
      user: {
        id: user.user_id,
        name: user.name,
        email: user.email,
        status: user.status,
        roles,
        permissions
      }
    });

  } catch (err) {

    console.error('Auth me error:', err);

    res.status(500).json({
      success: false,
      error: 'No se pudo comprobar la sesión'
    });

  }

});


// Cerrar sesión
app.post('/api/auth/logout', async (req, res) => {

  try {

    const token = getCookie(req, 'rc_session');

    if (token) {

      const tokenHash = hashSessionToken(token);

      const session = await get(`
        SELECT user_id
        FROM sessions
        WHERE token_hash = ?
      `, [
        tokenHash
      ]);

      await run(`
        DELETE FROM sessions
        WHERE token_hash = ?
      `, [
        tokenHash
      ]);

      if (session) {

        await history(
          'user',
          session.user_id,
          'logout',
          'Cierre de sesión'
        );

      }

    }

    res.setHeader(
      'Set-Cookie',
      [
        'rc_session=',
        'Max-Age=0',
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        process.env.NODE_ENV === 'production'
          ? 'Secure'
          : ''
      ].filter(Boolean).join('; ')
    );

    res.json({
      success: true
    });

  } catch (err) {

    console.error('Logout error:', err);

    res.status(500).json({
      success: false,
      error: 'No se pudo cerrar la sesión'
    });

  }

});

// ===============================
// USERS
// ===============================

// Obtener todos los usuarios
app.get('/api/users', async (req, res) => {
  try {

    const users = await all(`
      SELECT
        u.id,
        u.name,
        u.email,
        u.status,
        u.created_at,
        GROUP_CONCAT(r.name, '|||') AS roles
      FROM users u
      LEFT JOIN user_roles ur
        ON ur.user_id = u.id
      LEFT JOIN roles r
        ON r.id = ur.role_id
      GROUP BY u.id
      ORDER BY u.name COLLATE NOCASE ASC
    `);

    const formattedUsers = users.map(user => ({
      ...user,
      roles: user.roles
        ? user.roles.split('|||')
        : []
    }));

    res.json({
      success: true,
      users: formattedUsers
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      success: false,
      error: err.message
    });

  }
});


// Obtener un usuario específico
app.get('/api/users/:id', async (req, res) => {
  try {

    const user = await get(`
      SELECT
        id,
        name,
        email,
        status,
        created_at
      FROM users
      WHERE id = ?
    `, [req.params.id]);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Usuario no encontrado'
      });
    }

    const roles = await all(`
      SELECT
        r.id,
        r.name,
        r.description
      FROM roles r
      INNER JOIN user_roles ur
        ON ur.role_id = r.id
      WHERE ur.user_id = ?
      ORDER BY r.name COLLATE NOCASE ASC
    `, [req.params.id]);

    user.roles = roles;

    res.json({
      success: true,
      user
    });

  } catch (err) {

    res.status(500).json({
      success: false,
      error: err.message
    });

  }
});


// Crear usuario
app.post('/api/users', async (req, res) => {
  try {

    const {
      name,
      email,
      password,
      status,
      role_ids
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Nombre, correo y contraseña son obligatorios'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        error: 'La contraseña debe tener mínimo 8 caracteres'
      });
    }

    const existingUser = await get(`
      SELECT id
      FROM users
      WHERE email = ?
    `, [email.trim().toLowerCase()]);

    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'Ya existe un usuario con ese correo'
      });
    }

    const passwordHash = await hashPassword(password);

    const result = await run(`
      INSERT INTO users
      (name, email, password_hash, status)
      VALUES (?, ?, ?, ?)
    `, [
      name.trim(),
      email.trim().toLowerCase(),
      passwordHash,
      status || 'Activo'
    ]);

    // Asignar múltiples roles
    if (Array.isArray(role_ids)) {

      for (const roleId of role_ids) {

        await run(`
          INSERT OR IGNORE INTO user_roles
          (user_id, role_id)
          VALUES (?, ?)
        `, [
          result.id,
          roleId
        ]);

      }

    }

    await history(
      'user',
      result.id,
      'created',
      `Usuario creado: ${name}`
    );

    const user = await get(`
      SELECT
        id,
        name,
        email,
        status,
        created_at
      FROM users
      WHERE id = ?
    `, [result.id]);

    const roles = await all(`
      SELECT
        r.id,
        r.name,
        r.description
      FROM roles r
      INNER JOIN user_roles ur
        ON ur.role_id = r.id
      WHERE ur.user_id = ?
    `, [result.id]);

    user.roles = roles;

    res.json({
      success: true,
      user
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      success: false,
      error: err.message
    });

  }
});


// Editar usuario
app.put('/api/users/:id', async (req, res) => {
  try {

    const id = req.params.id;

    const {
      name,
      email,
      password,
      status,
      role_ids
    } = req.body;

    const existingUser = await get(`
      SELECT *
      FROM users
      WHERE id = ?
    `, [id]);

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        error: 'Usuario no encontrado'
      });
    }

    let passwordHash = existingUser.password_hash;

    if (password) {

      if (password.length < 8) {
        return res.status(400).json({
          success: false,
          error: 'La contraseña debe tener mínimo 8 caracteres'
        });
      }

      passwordHash = await hashPassword(password);
    }

    await run(`
      UPDATE users SET
        name = ?,
        email = ?,
        password_hash = ?,
        status = ?
      WHERE id = ?
    `, [
      name || existingUser.name,
      email
        ? email.trim().toLowerCase()
        : existingUser.email,
      passwordHash,
      status || existingUser.status,
      id
    ]);

    // Actualizar roles
    if (Array.isArray(role_ids)) {

      await run(`
        DELETE FROM user_roles
        WHERE user_id = ?
      `, [id]);

      for (const roleId of role_ids) {

        await run(`
          INSERT OR IGNORE INTO user_roles
          (user_id, role_id)
          VALUES (?, ?)
        `, [
          id,
          roleId
        ]);

      }
    }

    await history(
      'user',
      id,
      'updated',
      `Usuario actualizado: ${name || existingUser.name}`
    );

    const user = await get(`
      SELECT
        id,
        name,
        email,
        status,
        created_at
      FROM users
      WHERE id = ?
    `, [id]);

    const roles = await all(`
      SELECT
        r.id,
        r.name,
        r.description
      FROM roles r
      INNER JOIN user_roles ur
        ON ur.role_id = r.id
      WHERE ur.user_id = ?
    `, [id]);

    user.roles = roles;

    res.json({
      success: true,
      user
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      success: false,
      error: err.message
    });

  }
});


// Activar / desactivar usuario
app.patch('/api/users/:id/status', async (req, res) => {
  try {

    const {
      status
    } = req.body;

    if (!['Activo', 'Inactivo'].includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Estado de usuario no válido'
      });
    }

    await run(`
      UPDATE users
      SET status = ?
      WHERE id = ?
    `, [
      status,
      req.params.id
    ]);

    await history(
      'user',
      req.params.id,
      'status',
      `Usuario marcado como: ${status}`
    );

    res.json({
      success: true
    });

  } catch (err) {

    res.status(500).json({
      success: false,
      error: err.message
    });

  }
});


// ===============================
// ROLES
// ===============================

// Obtener roles
app.get('/api/roles', async (req, res) => {
  try {

    const roles = await all(`
      SELECT
        id,
        name,
        description,
        status,
        created_at
      FROM roles
      ORDER BY name COLLATE NOCASE ASC
    `);

    res.json({
      success: true,
      roles
    });

  } catch (err) {

    res.status(500).json({
      success: false,
      error: err.message
    });

  }
});


// Crear rol
app.post('/api/roles', async (req, res) => {
  try {

    const {
      name,
      description,
      status
    } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'El nombre del rol es obligatorio'
      });
    }

    const existingRole = await get(`
      SELECT id
      FROM roles
      WHERE name = ?
    `, [name.trim()]);

    if (existingRole) {
      return res.status(409).json({
        success: false,
        error: 'Ese rol ya existe'
      });
    }

    const result = await run(`
      INSERT INTO roles
      (name, description, status)
      VALUES (?, ?, ?)
    `, [
      name.trim(),
      description || '',
      status || 'Activo'
    ]);

    await history(
      'role',
      result.id,
      'created',
      `Rol creado: ${name}`
    );

    const role = await get(`
      SELECT *
      FROM roles
      WHERE id = ?
    `, [result.id]);

    res.json({
      success: true,
      role
    });

  } catch (err) {

    res.status(500).json({
      success: false,
      error: err.message
    });

  }
});


// Editar rol
app.put('/api/roles/:id', async (req, res) => {
  try {

    const {
      name,
      description,
      status
    } = req.body;

    await run(`
      UPDATE roles SET
        name = ?,
        description = ?,
        status = ?
      WHERE id = ?
    `, [
      name,
      description || '',
      status || 'Activo',
      req.params.id
    ]);

    await history(
      'role',
      req.params.id,
      'updated',
      `Rol actualizado: ${name}`
    );

    const role = await get(`
      SELECT *
      FROM roles
      WHERE id = ?
    `, [req.params.id]);

    res.json({
      success: true,
      role
    });

  } catch (err) {

    res.status(500).json({
      success: false,
      error: err.message
    });

  }
});


// Asignar roles a un usuario
app.put('/api/users/:id/roles', async (req, res) => {
  try {

    const {
      role_ids
    } = req.body;

    if (!Array.isArray(role_ids)) {
      return res.status(400).json({
        success: false,
        error: 'role_ids debe ser un arreglo'
      });
    }

    await run(`
      DELETE FROM user_roles
      WHERE user_id = ?
    `, [req.params.id]);

    for (const roleId of role_ids) {

      await run(`
        INSERT OR IGNORE INTO user_roles
        (user_id, role_id)
        VALUES (?, ?)
      `, [
        req.params.id,
        roleId
      ]);

    }

    await history(
      'user',
      req.params.id,
      'roles',
      'Roles del usuario actualizados'
    );

    const roles = await all(`
      SELECT
        r.id,
        r.name,
        r.description
      FROM roles r
      INNER JOIN user_roles ur
        ON ur.role_id = r.id
      WHERE ur.user_id = ?
      ORDER BY r.name COLLATE NOCASE ASC
    `, [req.params.id]);

    res.json({
      success: true,
      roles
    });

  } catch (err) {

    res.status(500).json({
      success: false,
      error: err.message
    });

  }
});


// ===============================
// PERMISSIONS
// ===============================

// Obtener permisos
app.get('/api/permissions', async (req, res) => {
  try {

    const permissions = await all(`
      SELECT *
      FROM permissions
      ORDER BY name COLLATE NOCASE ASC
    `);

    res.json({
      success: true,
      permissions
    });

  } catch (err) {

    res.status(500).json({
      success: false,
      error: err.message
    });

  }
});


// Crear permiso
app.post('/api/permissions', async (req, res) => {
  try {

    const {
      name,
      description
    } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'El nombre del permiso es obligatorio'
      });
    }

    const existingPermission = await get(`
      SELECT id
      FROM permissions
      WHERE name = ?
    `, [name.trim()]);

    if (existingPermission) {
      return res.status(409).json({
        success: false,
        error: 'Ese permiso ya existe'
      });
    }

    const result = await run(`
      INSERT INTO permissions
      (name, description)
      VALUES (?, ?)
    `, [
      name.trim(),
      description || ''
    ]);

    await history(
      'permission',
      result.id,
      'created',
      `Permiso creado: ${name}`
    );

    const permission = await get(`
      SELECT *
      FROM permissions
      WHERE id = ?
    `, [result.id]);

    res.json({
      success: true,
      permission
    });

  } catch (err) {

    res.status(500).json({
      success: false,
      error: err.message
    });

  }
});


// Asignar permisos a un rol
app.put('/api/roles/:id/permissions', async (req, res) => {
  try {

    const {
      permission_ids
    } = req.body;

    if (!Array.isArray(permission_ids)) {
      return res.status(400).json({
        success: false,
        error: 'permission_ids debe ser un arreglo'
      });
    }

    await run(`
      DELETE FROM role_permissions
      WHERE role_id = ?
    `, [req.params.id]);

    for (const permissionId of permission_ids) {

      await run(`
        INSERT OR IGNORE INTO role_permissions
        (role_id, permission_id)
        VALUES (?, ?)
      `, [
        req.params.id,
        permissionId
      ]);

    }

    await history(
      'role',
      req.params.id,
      'permissions',
      'Permisos del rol actualizados'
    );

    res.json({
      success: true
    });

  } catch (err) {

    res.status(500).json({
      success: false,
      error: err.message
    });

  }
});


// Obtener permisos de un rol
app.get('/api/roles/:id/permissions', async (req, res) => {
  try {

    const permissions = await all(`
      SELECT
        p.id,
        p.name,
        p.description
      FROM permissions p
      INNER JOIN role_permissions rp
        ON rp.permission_id = p.id
      WHERE rp.role_id = ?
      ORDER BY p.name COLLATE NOCASE ASC
    `, [req.params.id]);

    res.json({
      success: true,
      permissions
    });

  } catch (err) {

    res.status(500).json({
      success: false,
      error: err.message
    });

  }
});

// ===============================
// DASHBOARD
// ===============================

app.get('/api/dashboard', async (req, res) => {
  try {
    const today = new Date().toISOString().slice(0, 10);

    const [
      pending,
      overdue,
      todayTasks,
      productions,
      meetings,
      deliveries,
      contents,
      campaigns
    ] = await Promise.all([
      all(`
        SELECT * FROM tasks
        WHERE status NOT IN ('Completada','Cancelada')
        ORDER BY due_date ASC
      `),

      all(`
        SELECT * FROM tasks
        WHERE due_date < ?
        AND status NOT IN ('Completada','Cancelada')
        ORDER BY due_date ASC
      `, [today]),

      all(`
        SELECT * FROM tasks
        WHERE due_date = ?
        ORDER BY due_time ASC
      `, [today]),

      all(`
        SELECT * FROM productions
        ORDER BY date ASC
      `),

      all(`
        SELECT * FROM meetings
        ORDER BY date ASC, time ASC
      `),

      all(`
        SELECT * FROM deliveries
        ORDER BY date ASC
      `),

      all(`
        SELECT * FROM contents
        ORDER BY publish_date ASC
      `),

      all(`
        SELECT * FROM campaigns
        ORDER BY start_date ASC
      `)
    ]);

    res.json({
      success: true,
      pending,
      overdue,
      todayTasks,
      productions,
      meetings,
      deliveries,
      contents,
      campaigns
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// ===============================
// CLIENTS
// ===============================

app.get('/api/clients', async (req, res) => {
  try {
    const clients = await all(`
      SELECT * FROM clients
      ORDER BY name COLLATE NOCASE ASC
    `);

    res.json({
      success: true,
      clients
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

app.post('/api/clients', async (req, res) => {
  try {
    const {
      name,
      company,
      contact,
      phone,
      email,
      social,
      services,
      active_project,
      responsible,
      status,
      notes,
      start_date
    } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'El nombre del cliente es obligatorio'
      });
    }

    const result = await run(`
      INSERT INTO clients
      (name, company, contact, phone, email, social, services,
       active_project, responsible, status, notes, start_date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      name,
      company || '',
      contact || '',
      phone || '',
      email || '',
      social || '',
      services || '',
      active_project || '',
      responsible || '',
      status || 'Activo',
      notes || '',
      start_date || ''
    ]);

    await history(
      'client',
      result.id,
      'created',
      `Cliente creado: ${name}`
    );

    const client = await get(
      `SELECT * FROM clients WHERE id = ?`,
      [result.id]
    );

    res.json({
      success: true,
      client
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

app.put('/api/clients/:id', async (req, res) => {
  try {
    const id = req.params.id;

    const {
      name,
      company,
      contact,
      phone,
      email,
      social,
      services,
      active_project,
      responsible,
      status,
      notes,
      start_date
    } = req.body;

    await run(`
      UPDATE clients SET
        name = ?,
        company = ?,
        contact = ?,
        phone = ?,
        email = ?,
        social = ?,
        services = ?,
        active_project = ?,
        responsible = ?,
        status = ?,
        notes = ?,
        start_date = ?
      WHERE id = ?
    `, [
      name,
      company || '',
      contact || '',
      phone || '',
      email || '',
      social || '',
      services || '',
      active_project || '',
      responsible || '',
      status || 'Activo',
      notes || '',
      start_date || '',
      id
    ]);

    await history(
      'client',
      id,
      'updated',
      `Cliente actualizado: ${name}`
    );

    const client = await get(
      `SELECT * FROM clients WHERE id = ?`,
      [id]
    );

    res.json({
      success: true,
      client
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// ===============================
// TASKS
// ===============================

app.get('/api/tasks', async (req, res) => {
  try {
    const tasks = await all(`
      SELECT * FROM tasks
      ORDER BY
        CASE
          WHEN status = 'Completada' THEN 2
          ELSE 1
        END,
        due_date ASC,
        due_time ASC
    `);

    res.json({
      success: true,
      tasks
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

app.post('/api/tasks', async (req, res) => {
  try {
    const {
      title,
      description,
      client_id,
      project_id,
      responsible,
      type,
      status,
      priority,
      start_date,
      due_date,
      due_time,
      notes
    } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        error: 'El nombre de la tarea es obligatorio'
      });
    }

    const result = await run(`
      INSERT INTO tasks
      (title, description, client_id, project_id, responsible, type,
       status, priority, start_date, due_date, due_time, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title,
      description || '',
      client_id || null,
      project_id || null,
      responsible || '',
      type || 'Otro',
      status || 'Pendiente',
      priority || 'Media',
      start_date || '',
      due_date || '',
      due_time || '',
      notes || ''
    ]);

    await history(
      'task',
      result.id,
      'created',
      `Tarea creada: ${title}`
    );

    const task = await get(
      `SELECT * FROM tasks WHERE id = ?`,
      [result.id]
    );

    res.json({
      success: true,
      task
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

app.put('/api/tasks/:id', async (req, res) => {
  try {
    const id = req.params.id;

    const {
      title,
      description,
      client_id,
      project_id,
      responsible,
      type,
      status,
      priority,
      start_date,
      due_date,
      due_time,
      notes
    } = req.body;

    await run(`
      UPDATE tasks SET
        title = ?,
        description = ?,
        client_id = ?,
        project_id = ?,
        responsible = ?,
        type = ?,
        status = ?,
        priority = ?,
        start_date = ?,
        due_date = ?,
        due_time = ?,
        notes = ?
      WHERE id = ?
    `, [
      title,
      description || '',
      client_id || null,
      project_id || null,
      responsible || '',
      type || 'Otro',
      status || 'Pendiente',
      priority || 'Media',
      start_date || '',
      due_date || '',
      due_time || '',
      notes || '',
      id
    ]);

    if (status === 'Completada') {
      await run(`
        UPDATE tasks
        SET completed_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [id]);
    }

    await history(
      'task',
      id,
      'updated',
      `Tarea actualizada: ${title}`
    );

    const task = await get(
      `SELECT * FROM tasks WHERE id = ?`,
      [id]
    );

    res.json({
      success: true,
      task
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

app.patch('/api/tasks/:id/status', async (req, res) => {
  try {
    const id = req.params.id;
    const { status } = req.body;

    await run(`
      UPDATE tasks
      SET status = ?,
          completed_at = CASE
            WHEN ? = 'Completada'
            THEN CURRENT_TIMESTAMP
            ELSE completed_at
          END
      WHERE id = ?
    `, [status, status, id]);

    await history(
      'task',
      id,
      'status',
      `Estado cambiado a: ${status}`
    );

    const task = await get(
      `SELECT * FROM tasks WHERE id = ?`,
      [id]
    );

    res.json({
      success: true,
      task
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// ===============================
// PROJECTS
// ===============================

app.get('/api/projects', async (req, res) => {
  try {
    const projects = await all(`
      SELECT * FROM projects
      ORDER BY name COLLATE NOCASE ASC
    `);

    res.json({
      success: true,
      projects
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

app.post('/api/projects', async (req, res) => {
  try {
    const {
      name,
      client_id,
      responsible,
      start_date,
      end_date,
      status,
      objective,
      description
    } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'El nombre del proyecto es obligatorio'
      });
    }

    const result = await run(`
      INSERT INTO projects
      (name, client_id, responsible, start_date, end_date,
       status, objective, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      name,
      client_id || null,
      responsible || '',
      start_date || '',
      end_date || '',
      status || 'Activo',
      objective || '',
      description || ''
    ]);

    await history(
      'project',
      result.id,
      'created',
      `Proyecto creado: ${name}`
    );

    const project = await get(
      `SELECT * FROM projects WHERE id = ?`,
      [result.id]
    );

    res.json({
      success: true,
      project
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// ===============================
// PRODUCTIONS
// ===============================

app.get('/api/productions', async (req, res) => {
  try {
    const productions = await all(`
      SELECT * FROM productions
      ORDER BY date ASC, time ASC
    `);

    res.json({
      success: true,
      productions
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

app.post('/api/productions', async (req, res) => {
  try {
    const {
      name,
      client_id,
      project_id,
      type,
      date,
      time,
      location,
      responsible,
      pieces,
      content_type,
      models,
      estimated_duration,
      notes,
      status
    } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'El nombre de la producción es obligatorio'
      });
    }

    const result = await run(`
      INSERT INTO productions
      (name, client_id, project_id, type, date, time, location,
       responsible, pieces, content_type, models, estimated_duration,
       notes, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      name,
      client_id || null,
      project_id || null,
      type || '',
      date || '',
      time || '',
      location || '',
      responsible || '',
      Number(pieces) || 0,
      content_type || '',
      models || '',
      estimated_duration || '',
      notes || '',
      status || 'Preproducción'
    ]);

    await history(
      'production',
      result.id,
      'created',
      `Producción creada: ${name}`
    );

    // Tarea automática de preproducción
    const taskResult = await run(`
      INSERT INTO tasks
      (title, description, client_id, project_id, responsible,
       type, status, priority, start_date, due_date, due_time, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      `Preproducción — ${name}`,
      'Preparar y confirmar todos los elementos necesarios para la producción.',
      client_id || null,
      project_id || null,
      responsible || '',
      'Producción audiovisual',
      'Pendiente',
      'Alta',
      date || '',
      date || '',
      time || '',
      'Tarea generada automáticamente por la producción.'
    ]);

    await history(
      'task',
      taskResult.id,
      'created',
      `Tarea automática de producción: ${name}`
    );

    const production = await get(
      `SELECT * FROM productions WHERE id = ?`,
      [result.id]
    );

    res.json({
      success: true,
      production,
      task: {
        id: taskResult.id
      }
    });

  } catch (err) {
    console.error(err);

    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// ===============================
// CONTENT
// ===============================

app.get('/api/contents', async (req, res) => {
  try {
    const contents = await all(`
      SELECT * FROM contents
      ORDER BY publish_date ASC
    `);

    res.json({
      success: true,
      contents
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

app.post('/api/contents', async (req, res) => {
  try {
    const {
      title,
      client_id,
      project_id,
      platform,
      format,
      topic,
      objective,
      cta,
      publish_date,
      responsible,
      status,
      notes
    } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        error: 'El título del contenido es obligatorio'
      });
    }

    const result = await run(`
      INSERT INTO contents
      (title, client_id, project_id, platform, format, topic,
       objective, cta, publish_date, responsible, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title,
      client_id || null,
      project_id || null,
      platform || '',
      format || '',
      topic || '',
      objective || '',
      cta || '',
      publish_date || '',
      responsible || '',
      status || 'Idea',
      notes || ''
    ]);

    await history(
      'content',
      result.id,
      'created',
      `Contenido creado: ${title}`
    );

    const content = await get(
      `SELECT * FROM contents WHERE id = ?`,
      [result.id]
    );

    res.json({
      success: true,
      content
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// ===============================
// CAMPAIGNS
// ===============================

app.get('/api/campaigns', async (req, res) => {
  try {
    const campaigns = await all(`
      SELECT * FROM campaigns
      ORDER BY start_date ASC
    `);

    res.json({
      success: true,
      campaigns
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

app.post('/api/campaigns', async (req, res) => {
  try {
    const {
      name,
      client_id,
      project_id,
      responsible,
      platform,
      objective,
      start_date,
      end_date,
      status,
      budget,
      notes
    } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'El nombre de la campaña es obligatorio'
      });
    }

    const result = await run(`
      INSERT INTO campaigns
      (name, client_id, project_id, responsible, platform,
       objective, start_date, end_date, status, budget, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      name,
      client_id || null,
      project_id || null,
      responsible || '',
      platform || '',
      objective || '',
      start_date || '',
      end_date || '',
      status || 'Planificación',
      Number(budget) || 0,
      notes || ''
    ]);

    await history(
      'campaign',
      result.id,
      'created',
      `Campaña creada: ${name}`
    );

    res.json({
      success: true,
      id: result.id
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// ===============================
// MEETINGS
// ===============================

app.get('/api/meetings', async (req, res) => {
  try {
    const meetings = await all(`
      SELECT * FROM meetings
      ORDER BY date ASC, time ASC
    `);

    res.json({
      success: true,
      meetings
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

app.post('/api/meetings', async (req, res) => {
  try {
    const {
      title,
      client_id,
      project_id,
      responsible,
      date,
      time,
      location,
      notes,
      status
    } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        error: 'El nombre de la reunión es obligatorio'
      });
    }

    const result = await run(`
      INSERT INTO meetings
      (title, client_id, project_id, responsible, date,
       time, location, notes, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title,
      client_id || null,
      project_id || null,
      responsible || '',
      date || '',
      time || '',
      location || '',
      notes || '',
      status || 'Pendiente'
    ]);

    await history(
      'meeting',
      result.id,
      'created',
      `Reunión creada: ${title}`
    );

    res.json({
      success: true,
      id: result.id
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// ===============================
// DELIVERIES
// ===============================

app.get('/api/deliveries', async (req, res) => {
  try {
    const deliveries = await all(`
      SELECT * FROM deliveries
      ORDER BY date ASC, time ASC
    `);

    res.json({
      success: true,
      deliveries
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

app.post('/api/deliveries', async (req, res) => {
  try {
    const {
      title,
      client_id,
      project_id,
      responsible,
      date,
      time,
      status,
      notes
    } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        error: 'El nombre de la entrega es obligatorio'
      });
    }

    const result = await run(`
      INSERT INTO deliveries
      (title, client_id, project_id, responsible,
       date, time, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title,
      client_id || null,
      project_id || null,
      responsible || '',
      date || '',
      time || '',
      status || 'Pendiente',
      notes || ''
    ]);

    await history(
      'delivery',
      result.id,
      'created',
      `Entrega creada: ${title}`
    );

    res.json({
      success: true,
      id: result.id
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// ===============================
// EVENTS
// ===============================

app.get('/api/events', async (req, res) => {
  try {
    const events = await all(`
      SELECT * FROM events
      ORDER BY date ASC, time ASC
    `);

    res.json({
      success: true,
      events
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

app.post('/api/events', async (req, res) => {
  try {
    const {
      title,
      type,
      client_id,
      project_id,
      date,
      time,
      location,
      responsible,
      notes
    } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        error: 'El nombre del evento es obligatorio'
      });
    }

    const result = await run(`
      INSERT INTO events
      (title, type, client_id, project_id, date, time,
       location, responsible, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title,
      type || '',
      client_id || null,
      project_id || null,
      date || '',
      time || '',
      location || '',
      responsible || '',
      notes || ''
    ]);

    await history(
      'event',
      result.id,
      'created',
      `Evento creado: ${title}`
    );

    res.json({
      success: true,
      id: result.id
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// ===============================
// HISTORY
// ===============================

app.get('/api/history', async (req, res) => {
  try {
    const historyRows = await all(`
      SELECT * FROM activity_history
      ORDER BY created_at DESC
    `);

    res.json({
      success: true,
      history: historyRows
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// ===============================
// SEARCH
// ===============================

app.get('/api/search', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();

    if (!q) {
      return res.json({
        success: true,
        results: {
          clients: [],
          tasks: [],
          productions: [],
          contents: []
        }
      });
    }

    const like = `%${q}%`;

    const [clients, tasks, productions, contents] = await Promise.all([
      all(`
        SELECT * FROM clients
        WHERE name LIKE ?
        OR company LIKE ?
        OR contact LIKE ?
      `, [like, like, like]),

      all(`
        SELECT * FROM tasks
        WHERE title LIKE ?
        OR description LIKE ?
        OR responsible LIKE ?
      `, [like, like, like]),

      all(`
        SELECT * FROM productions
        WHERE name LIKE ?
        OR location LIKE ?
        OR responsible LIKE ?
      `, [like, like, like]),

      all(`
        SELECT * FROM contents
        WHERE title LIKE ?
        OR topic LIKE ?
        OR objective LIKE ?
      `, [like, like, like])
    ]);

    res.json({
      success: true,
      results: {
        clients,
        tasks,
        productions,
        contents
      }
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

// ===============================
// HEALTH
// ===============================

app.get('/api/health', async (req, res) => {
  res.json({
    success: true,
    status: 'online',
    service: 'RC Producciones — Content OS',
    timestamp: new Date().toISOString()
  });
});

// ===============================
// FRONTEND FALLBACK
// ===============================

app.use((req, res) => {
  res.sendFile(
    path.join(__dirname, 'public', 'index.html')
  );
});

// ===============================
// ERROR HANDLER
// ===============================

app.use((err, req, res, next) => {
  console.error(err);

  if (res.headersSent) {
    return next(err);
  }

  res.status(500).json({
    success: false,
    error: err.message || 'Error interno del servidor'
  });
});

// ===============================
// START
// ===============================

app.listen(PORT, () => {
  console.log('');
  console.log('======================================');
  console.log(' RC PRODUCCIONES — CONTENT OS');
  console.log('======================================');
  console.log(` Servidor: http://localhost:${PORT}`);
  console.log(` Base de datos: ${dbPath}`);
  console.log(' Estado: ONLINE');
  console.log('======================================');
  console.log('');
});
