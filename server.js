const express = require("express");
const path = require("path");
const fs = require("fs");
const sqlite3 = require("sqlite3").verbose();

const app = express();

const PORT = process.env.PORT || 3000;

/* =========================================================
   CONFIGURACIÓN
========================================================= */

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, "public")));


/* =========================================================
   CARPETA DE BASE DE DATOS
========================================================= */

const dataDir = path.join(__dirname, "data");

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, "rc_content_os.db");

const db = new sqlite3.Database(dbPath, (error) => {

  if (error) {
    console.error("❌ Error conectando a SQLite:", error.message);
  } else {
    console.log("✅ Base de datos conectada");
  }

});


/* =========================================================
   INICIALIZAR BASE DE DATOS
========================================================= */

db.serialize(() => {

  /*
    CLIENTES
  */

  db.run(`
    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      company TEXT,
      phone TEXT,
      email TEXT,
      social TEXT,
      services TEXT,
      responsible TEXT,
      status TEXT DEFAULT 'Activo',
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);


  /*
    TAREAS
  */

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
      start_date TEXT,
      due_date TEXT,
      due_time TEXT,
      notes TEXT,
      completed_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY (client_id)
      REFERENCES clients(id)
    )
  `);


  /*
    PROYECTOS
  */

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
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY (client_id)
      REFERENCES clients(id)
    )
  `);


  /*
    PRODUCCIONES
  */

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
      estimated_duration TEXT,
      status TEXT DEFAULT 'Preproducción',
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY (client_id)
      REFERENCES clients(id),

      FOREIGN KEY (project_id)
      REFERENCES projects(id)
    )
  `);


  /*
    CONTENIDOS
  */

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
      status TEXT DEFAULT 'Idea',
      publish_date TEXT,
      responsible TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY (client_id)
      REFERENCES clients(id),

      FOREIGN KEY (project_id)
      REFERENCES projects(id)
    )
  `);


  /*
    CAMPAÑAS
  */

  db.run(`
    CREATE TABLE IF NOT EXISTS campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      client_id INTEGER,
      responsible TEXT,
      objective TEXT,
      status TEXT DEFAULT 'Planificación',
      budget REAL DEFAULT 0,
      start_date TEXT,
      end_date TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY (client_id)
      REFERENCES clients(id)
    )
  `);


  /*
    REUNIONES
  */

  db.run(`
    CREATE TABLE IF NOT EXISTS meetings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      client_id INTEGER,
      date TEXT,
      time TEXT,
      duration TEXT,
      location TEXT,
      responsible TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY (client_id)
      REFERENCES clients(id)
    )
  `);


  /*
    ENTREGAS
  */

  db.run(`
    CREATE TABLE IF NOT EXISTS deliveries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      client_id INTEGER,
      project_id INTEGER,
      type TEXT,
      status TEXT DEFAULT 'Pendiente',
      due_date TEXT,
      responsible TEXT,
      link TEXT,
      notes TEXT,
      delivered_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY (client_id)
      REFERENCES clients(id),

      FOREIGN KEY (project_id)
      REFERENCES projects(id)
    )
  `);


  /*
    EVENTOS DEL CALENDARIO
  */

  db.run(`
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      type TEXT,
      client_id INTEGER,
      date TEXT,
      time TEXT,
      end_time TEXT,
      location TEXT,
      responsible TEXT,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY (client_id)
      REFERENCES clients(id)
    )
  `);


  /*
    HISTÓRICO
  */

  db.run(`
    CREATE TABLE IF NOT EXISTS activity_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_type TEXT,
      entity_id INTEGER,
      action TEXT,
      description TEXT,
      user_name TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

});


/* =========================================================
   FUNCIONES AUXILIARES
========================================================= */

function run(sql, params = []) {

  return new Promise((resolve, reject) => {

    db.run(sql, params, function (error) {

      if (error) {
        reject(error);
        return;
      }

      resolve({
        id: this.lastID,
        changes: this.changes
      });

    });

  });

}


function all(sql, params = []) {

  return new Promise((resolve, reject) => {

    db.all(sql, params, (error, rows) => {

      if (error) {
        reject(error);
        return;
      }

      resolve(rows);

    });

  });

}


function get(sql, params = []) {

  return new Promise((resolve, reject) => {

    db.get(sql, params, (error, row) => {

      if (error) {
        reject(error);
        return;
      }

      resolve(row);

    });

  });

}


async function addHistory(
  entityType,
  entityId,
  action,
  description
) {

  try {

    await run(`
      INSERT INTO activity_history
      (
        entity_type,
        entity_id,
        action,
        description,
        user_name
      )
      VALUES (?, ?, ?, ?, ?)
    `, [
      entityType,
      entityId,
      action,
      description,
      "RC"
    ]);

  } catch (error) {

    console.error(
      "Error guardando histórico:",
      error.message
    );

  }

}


/* =========================================================
   API — DASHBOARD
========================================================= */

app.get("/api/dashboard", async (req, res) => {

  try {

    const tasks = await all(`
      SELECT *
      FROM tasks
      ORDER BY
        CASE priority
          WHEN 'Urgente' THEN 1
          WHEN 'Alta' THEN 2
          WHEN 'Media' THEN 3
          WHEN 'Baja' THEN 4
          ELSE 5
        END,
        due_date ASC
    `);

    const clients = await all(`
      SELECT *
      FROM clients
      ORDER BY created_at DESC
    `);

    const productions = await all(`
      SELECT *
      FROM productions
      ORDER BY date ASC
    `);

    const deliveries = await all(`
      SELECT *
      FROM deliveries
      ORDER BY due_date ASC
    `);

    const meetings = await all(`
      SELECT *
      FROM meetings
      ORDER BY date ASC, time ASC
    `);

    res.json({
      success: true,
      tasks,
      clients,
      productions,
      deliveries,
      meetings
    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      success: false,
      error: "No se pudo cargar el dashboard."
    });

  }

});


/* =========================================================
   CLIENTES
========================================================= */

app.get("/api/clients", async (req, res) => {

  try {

    const clients = await all(`
      SELECT *
      FROM clients
      ORDER BY created_at DESC
    `);

    res.json({
      success: true,
      clients
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


app.get("/api/clients/:id", async (req, res) => {

  try {

    const client = await get(`
      SELECT *
      FROM clients
      WHERE id = ?
    `, [
      req.params.id
    ]);

    if (!client) {

      return res.status(404).json({
        success: false,
        error: "Cliente no encontrado."
      });

    }

    res.json({
      success: true,
      client
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


app.post("/api/clients", async (req, res) => {

  try {

    const {
      name,
      company,
      phone,
      email,
      social,
      services,
      responsible,
      status,
      notes
    } = req.body;

    if (!name || !name.trim()) {

      return res.status(400).json({
        success: false,
        error: "El nombre del cliente es obligatorio."
      });

    }

    const result = await run(`
      INSERT INTO clients
      (
        name,
        company,
        phone,
        email,
        social,
        services,
        responsible,
        status,
        notes
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      name,
      company || "",
      phone || "",
      email || "",
      social || "",
      services || "",
      responsible || "",
      status || "Activo",
      notes || ""
    ]);

    await addHistory(
      "client",
      result.id,
      "created",
      `Cliente creado: ${name}`
    );

    const client = await get(`
      SELECT *
      FROM clients
      WHERE id = ?
    `, [result.id]);

    res.status(201).json({
      success: true,
      client
    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      success: false,
      error: "No se pudo crear el cliente."
    });

  }

});


app.put("/api/clients/:id", async (req, res) => {

  try {

    const {
      name,
      company,
      phone,
      email,
      social,
      services,
      responsible,
      status,
      notes
    } = req.body;

    const result = await run(`
      UPDATE clients
      SET
        name = ?,
        company = ?,
        phone = ?,
        email = ?,
        social = ?,
        services = ?,
        responsible = ?,
        status = ?,
        notes = ?
      WHERE id = ?
    `, [
      name,
      company || "",
      phone || "",
      email || "",
      social || "",
      services || "",
      responsible || "",
      status || "Activo",
      notes || "",
      req.params.id
    ]);

    if (!result.changes) {

      return res.status(404).json({
        success: false,
        error: "Cliente no encontrado."
      });

    }

    await addHistory(
      "client",
      req.params.id,
      "updated",
      `Cliente actualizado: ${name}`
    );

    res.json({
      success: true
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


/* =========================================================
   TAREAS
========================================================= */

app.get("/api/tasks", async (req, res) => {

  try {

    let sql = `
      SELECT
        tasks.*,
        clients.name AS client_name
      FROM tasks
      LEFT JOIN clients
        ON tasks.client_id = clients.id
    `;

    const conditions = [];
    const params = [];

    if (req.query.status) {

      conditions.push("tasks.status = ?");
      params.push(req.query.status);

    }

    if (req.query.responsible) {

      conditions.push("tasks.responsible = ?");
      params.push(req.query.responsible);

    }

    if (req.query.client_id) {

      conditions.push("tasks.client_id = ?");
      params.push(req.query.client_id);

    }

    if (conditions.length) {
      sql += ` WHERE ${conditions.join(" AND ")}`;
    }

    sql += `
      ORDER BY
        CASE tasks.status
          WHEN 'Pendiente' THEN 1
          WHEN 'En proceso' THEN 2
          WHEN 'En revisión' THEN 3
          WHEN 'Esperando aprobación' THEN 4
          WHEN 'Completada' THEN 5
          ELSE 6
        END,
        tasks.due_date ASC
    `;

    const tasks = await all(sql, params);

    res.json({
      success: true,
      tasks
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


app.get("/api/tasks/:id", async (req, res) => {

  try {

    const task = await get(`
      SELECT
        tasks.*,
        clients.name AS client_name
      FROM tasks
      LEFT JOIN clients
        ON tasks.client_id = clients.id
      WHERE tasks.id = ?
    `, [
      req.params.id
    ]);

    if (!task) {

      return res.status(404).json({
        success: false,
        error: "Tarea no encontrada."
      });

    }

    res.json({
      success: true,
      task
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


app.post("/api/tasks", async (req, res) => {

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

    if (!title || !title.trim()) {

      return res.status(400).json({
        success: false,
        error: "El nombre de la tarea es obligatorio."
      });

    }

    const result = await run(`
      INSERT INTO tasks
      (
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
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title,
      description || "",
      client_id || null,
      project_id || null,
      responsible || "",
      type || "",
      status || "Pendiente",
      priority || "Media",
      start_date || null,
      due_date || null,
      due_time || null,
      notes || ""
    ]);

    await addHistory(
      "task",
      result.id,
      "created",
      `Tarea creada: ${title}`
    );

    const task = await get(`
      SELECT *
      FROM tasks
      WHERE id = ?
    `, [result.id]);

    res.status(201).json({
      success: true,
      task
    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      success: false,
      error: "No se pudo crear la tarea."
    });

  }

});


app.put("/api/tasks/:id", async (req, res) => {

  try {

    const currentTask = await get(`
      SELECT *
      FROM tasks
      WHERE id = ?
    `, [req.params.id]);

    if (!currentTask) {

      return res.status(404).json({
        success: false,
        error: "Tarea no encontrada."
      });

    }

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

    let completedAt =
      currentTask.completed_at;

    if (
      status === "Completada" &&
      currentTask.status !== "Completada"
    ) {

      completedAt =
        new Date().toISOString();

    }

    if (
      status &&
      status !== "Completada"
    ) {

      completedAt = null;

    }

    await run(`
      UPDATE tasks
      SET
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
        notes = ?,
        completed_at = ?
      WHERE id = ?
    `, [
      title,
      description || "",
      client_id || null,
      project_id || null,
      responsible || "",
      type || "",
      status || currentTask.status,
      priority || currentTask.priority,
      start_date || null,
      due_date || null,
      due_time || null,
      notes || "",
      completedAt,
      req.params.id
    ]);

    await addHistory(
      "task",
      req.params.id,
      "updated",
      `Tarea actualizada: ${title}`
    );

    res.json({
      success: true
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


app.patch("/api/tasks/:id/status", async (req, res) => {

  try {

    const {
      status
    } = req.body;

    if (!status) {

      return res.status(400).json({
        success: false,
        error: "El estado es obligatorio."
      });

    }

    let completedAt = null;

    if (status === "Completada") {
      completedAt = new Date().toISOString();
    }

    const result = await run(`
      UPDATE tasks
      SET
        status = ?,
        completed_at = ?
      WHERE id = ?
    `, [
      status,
      completedAt,
      req.params.id
    ]);

    if (!result.changes) {

      return res.status(404).json({
        success: false,
        error: "Tarea no encontrada."
      });

    }

    await addHistory(
      "task",
      req.params.id,
      "status_changed",
      `Estado cambiado a: ${status}`
    );

    res.json({
      success: true
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


/* =========================================================
   PROYECTOS
========================================================= */

app.get("/api/projects", async (req, res) => {

  try {

    const projects = await all(`
      SELECT
        projects.*,
        clients.name AS client_name
      FROM projects
      LEFT JOIN clients
        ON projects.client_id = clients.id
      ORDER BY projects.created_at DESC
    `);

    res.json({
      success: true,
      projects
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


app.post("/api/projects", async (req, res) => {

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

    if (!name || !name.trim()) {

      return res.status(400).json({
        success: false,
        error: "El nombre del proyecto es obligatorio."
      });

    }

    const result = await run(`
      INSERT INTO projects
      (
        name,
        client_id,
        responsible,
        start_date,
        end_date,
        status,
        objective,
        description
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      name,
      client_id || null,
      responsible || "",
      start_date || null,
      end_date || null,
      status || "Activo",
      objective || "",
      description || ""
    ]);

    await addHistory(
      "project",
      result.id,
      "created",
      `Proyecto creado: ${name}`
    );

    res.status(201).json({
      success: true,
      id: result.id
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


/* =========================================================
   PRODUCCIONES
========================================================= */

app.get("/api/productions", async (req, res) => {

  try {

    const productions = await all(`
      SELECT
        productions.*,
        clients.name AS client_name
      FROM productions
      LEFT JOIN clients
        ON productions.client_id = clients.id
      ORDER BY productions.date ASC, productions.time ASC
    `);

    res.json({
      success: true,
      productions
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


app.post("/api/productions", async (req, res) => {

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
      estimated_duration,
      status,
      notes
    } = req.body;

    if (!name || !name.trim()) {

      return res.status(400).json({
        success: false,
        error: "El nombre de la producción es obligatorio."
      });

    }

    const result = await run(`
      INSERT INTO productions
      (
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
        estimated_duration,
        status,
        notes
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      name,
      client_id || null,
      project_id || null,
      type || "",
      date || null,
      time || null,
      location || "",
      responsible || "",
      Number(pieces) || 0,
      content_type || "",
      estimated_duration || "",
      status || "Preproducción",
      notes || ""
    ]);

    await addHistory(
      "production",
      result.id,
      "created",
      `Producción creada: ${name}`
    );

    /*
      AUTOMÁTICAMENTE CREAMOS UNA TAREA
      DE PREPRODUCCIÓN.
    */

    await run(`
      INSERT INTO tasks
      (
        title,
        description,
        client_id,
        project_id,
        responsible,
        type,
        status,
        priority,
        due_date
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      `Preproducción — ${name}`,
      "Preparar producción: concepto, guion, referencias, equipo, personal y logística.",
      client_id || null,
      project_id || null,
      responsible || "",
      "Producción audiovisual",
      "Pendiente",
      "Alta",
      date || null
    ]);

    res.status(201).json({
      success: true,
      id: result.id
    });

  } catch (error) {

    console.error(error);

    res.status(500).json({
      success: false,
      error: "No se pudo crear la producción."
    });

  }

});


/* =========================================================
   CONTENIDOS
========================================================= */

app.get("/api/contents", async (req, res) => {

  try {

    const contents = await all(`
      SELECT
        contents.*,
        clients.name AS client_name
      FROM contents
      LEFT JOIN clients
        ON contents.client_id = clients.id
      ORDER BY contents.publish_date ASC
    `);

    res.json({
      success: true,
      contents
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


app.post("/api/contents", async (req, res) => {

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
      status,
      publish_date,
      responsible,
      notes
    } = req.body;

    if (!title || !title.trim()) {

      return res.status(400).json({
        success: false,
        error: "El nombre del contenido es obligatorio."
      });

    }

    const result = await run(`
      INSERT INTO contents
      (
        title,
        client_id,
        project_id,
        platform,
        format,
        topic,
        objective,
        cta,
        status,
        publish_date,
        responsible,
        notes
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title,
      client_id || null,
      project_id || null,
      platform || "",
      format || "",
      topic || "",
      objective || "",
      cta || "",
      status || "Idea",
      publish_date || null,
      responsible || "",
      notes || ""
    ]);

    await addHistory(
      "content",
      result.id,
      "created",
      `Contenido creado: ${title}`
    );

    res.status(201).json({
      success: true,
      id: result.id
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


/* =========================================================
   CAMPAÑAS
========================================================= */

app.get("/api/campaigns", async (req, res) => {

  try {

    const campaigns = await all(`
      SELECT
        campaigns.*,
        clients.name AS client_name
      FROM campaigns
      LEFT JOIN clients
        ON campaigns.client_id = clients.id
      ORDER BY campaigns.created_at DESC
    `);

    res.json({
      success: true,
      campaigns
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


app.post("/api/campaigns", async (req, res) => {

  try {

    const {
      name,
      client_id,
      responsible,
      objective,
      status,
      budget,
      start_date,
      end_date,
      notes
    } = req.body;

    if (!name || !name.trim()) {

      return res.status(400).json({
        success: false,
        error: "El nombre de la campaña es obligatorio."
      });

    }

    const result = await run(`
      INSERT INTO campaigns
      (
        name,
        client_id,
        responsible,
        objective,
        status,
        budget,
        start_date,
        end_date,
        notes
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      name,
      client_id || null,
      responsible || "",
      objective || "",
      status || "Planificación",
      Number(budget) || 0,
      start_date || null,
      end_date || null,
      notes || ""
    ]);

    await addHistory(
      "campaign",
      result.id,
      "created",
      `Campaña creada: ${name}`
    );

    res.status(201).json({
      success: true,
      id: result.id
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


/* =========================================================
   REUNIONES
========================================================= */

app.get("/api/meetings", async (req, res) => {

  try {

    const meetings = await all(`
      SELECT
        meetings.*,
        clients.name AS client_name
      FROM meetings
      LEFT JOIN clients
        ON meetings.client_id = clients.id
      ORDER BY meetings.date ASC, meetings.time ASC
    `);

    res.json({
      success: true,
      meetings
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


app.post("/api/meetings", async (req, res) => {

  try {

    const {
      title,
      client_id,
      date,
      time,
      duration,
      location,
      responsible,
      notes
    } = req.body;

    if (!title || !title.trim()) {

      return res.status(400).json({
        success: false,
        error: "El título de la reunión es obligatorio."
      });

    }

    const result = await run(`
      INSERT INTO meetings
      (
        title,
        client_id,
        date,
        time,
        duration,
        location,
        responsible,
        notes
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title,
      client_id || null,
      date || null,
      time || null,
      duration || "",
      location || "",
      responsible || "",
      notes || ""
    ]);

    await addHistory(
      "meeting",
      result.id,
      "created",
      `Reunión creada: ${title}`
    );

    res.status(201).json({
      success: true,
      id: result.id
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


/* =========================================================
   ENTREGAS
========================================================= */

app.get("/api/deliveries", async (req, res) => {

  try {

    const deliveries = await all(`
      SELECT
        deliveries.*,
        clients.name AS client_name
      FROM deliveries
      LEFT JOIN clients
        ON deliveries.client_id = clients.id
      ORDER BY deliveries.due_date ASC
    `);

    res.json({
      success: true,
      deliveries
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


app.post("/api/deliveries", async (req, res) => {

  try {

    const {
      title,
      client_id,
      project_id,
      type,
      status,
      due_date,
      responsible,
      link,
      notes
    } = req.body;

    if (!title || !title.trim()) {

      return res.status(400).json({
        success: false,
        error: "El nombre de la entrega es obligatorio."
      });

    }

    const result = await run(`
      INSERT INTO deliveries
      (
        title,
        client_id,
        project_id,
        type,
        status,
        due_date,
        responsible,
        link,
        notes
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title,
      client_id || null,
      project_id || null,
      type || "",
      status || "Pendiente",
      due_date || null,
      responsible || "",
      link || "",
      notes || ""
    ]);

    await addHistory(
      "delivery",
      result.id,
      "created",
      `Entrega creada: ${title}`
    );

    res.status(201).json({
      success: true,
      id: result.id
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


/* =========================================================
   EVENTOS
========================================================= */

app.get("/api/events", async (req, res) => {

  try {

    const events = await all(`
      SELECT
        events.*,
        clients.name AS client_name
      FROM events
      LEFT JOIN clients
        ON events.client_id = clients.id
      ORDER BY events.date ASC, events.time ASC
    `);

    res.json({
      success: true,
      events
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


app.post("/api/events", async (req, res) => {

  try {

    const {
      title,
      type,
      client_id,
      date,
      time,
      end_time,
      location,
      responsible,
      description
    } = req.body;

    if (!title || !title.trim()) {

      return res.status(400).json({
        success: false,
        error: "El nombre del evento es obligatorio."
      });

    }

    const result = await run(`
      INSERT INTO events
      (
        title,
        type,
        client_id,
        date,
        time,
        end_time,
        location,
        responsible,
        description
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title,
      type || "",
      client_id || null,
      date || null,
      time || null,
      end_time || null,
      location || "",
      responsible || "",
      description || ""
    ]);

    await addHistory(
      "event",
      result.id,
      "created",
      `Evento creado: ${title}`
    );

    res.status(201).json({
      success: true,
      id: result.id
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


/* =========================================================
   HISTÓRICO
========================================================= */

app.get("/api/history", async (req, res) => {

  try {

    const history = await all(`
      SELECT *
      FROM activity_history
      ORDER BY created_at DESC
    `);

    res.json({
      success: true,
      history
    });

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


/* =========================================================
   BÚSQUEDA GLOBAL
========================================================= */

app.get("/api/search", async (req, res) => {

  try {

    const q =
      String(req.query.q || "")
        .trim()
        .toLowerCase();

    if (!q) {

      return res.json({
        success: true,
        results: []
      });

    }

    const like = `%${q}%`;

    const clients = await all(`
      SELECT
        id,
        name,
        company
      FROM clients
      WHERE
        LOWER(name) LIKE ?
        OR LOWER(company) LIKE ?
        OR LOWER(email) LIKE ?
    `, [
      like,
      like,
      like
    ]);

    const tasks = await all(`
      SELECT
        id,
        title,
        status,
        due_date
      FROM tasks
      WHERE
        LOWER(title) LIKE ?
        OR LOWER(description) LIKE ?
    `, [
      like,
      like
    ]);

    const productions = await all(`
      SELECT
        id,
        name,
        status,
        date
      FROM productions
      WHERE
        LOWER(name) LIKE ?
        OR LOWER(notes) LIKE ?
    `, [
      like,
      like
    ]);

    const contents = await all(`
      SELECT
        id,
        title,
        status,
        publish_date
      FROM contents
      WHERE
        LOWER(title) LIKE ?
        OR LOWER(topic) LIKE ?
    `, [
      like,
      like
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

  } catch (error) {

    res.status(500).json({
      success: false,
      error: error.message
    });

  }

});


/* =========================================================
   HEALTH CHECK
========================================================= */

app.get("/api/health", (req, res) => {

  res.json({
    success: true,
    app: "RC Producciones Content OS",
    status: "online",
    timestamp: new Date().toISOString()
  });

});


/* =========================================================
   FRONTEND
========================================================= */

app.get("*", (req, res) => {

  res.sendFile(
    path.join(__dirname, "public", "index.html")
  );

});


/* =========================================================
   ERROR HANDLER
========================================================= */

app.use((error, req, res, next) => {

  console.error(
    "Error del servidor:",
    error
  );

  res.status(500).json({
    success: false,
    error: "Error interno del servidor."
  });

});


/* =========================================================
   START SERVER
========================================================= */

app.listen(PORT, () => {

  console.log("");
  console.log("======================================");
  console.log(" RC PRODUCCIONES — CONTENT OS");
  console.log("======================================");
  console.log(` Servidor: http://localhost:${PORT}`);
  console.log(` Base de datos: ${dbPath}`);
  console.log(" Estado: ONLINE");
  console.log("======================================");
  console.log("");

});


/* =========================================================
   CERRAR SQLITE CORRECTAMENTE
========================================================= */

process.on("SIGINT", () => {

  db.close((error) => {

    if (error) {
      console.error(
        "Error cerrando base de datos:",
        error.message
      );
    }

    console.log(
      "Base de datos cerrada."
    );

    process.exit(0);

  });

});
