# Planificador de comidas

Aplicación para organizar comidas semanales y generar listas de la compra con PostgreSQL.

---

## 📐 Esquema de la Base de Datos

### Modelo de datos

* **`meals`:** nombre y descripción de cada plato.
* **`tags` y `meal_tags`:** etiquetas compartidas para clasificar cada plato: `Desayuno`, `Comida/Cena`, `Snack`, `Ligero`, `Alba` y `Guarniciones`.
* **`ingredients` y `meal_ingredients`:** ingredientes con cantidad y unidad por plato.
* **`meal_plans` y `meal_plan_items`:** planes semanales y asignaciones por día y momento (`Desayuno`, `Almuerzo`, `Guarniciones`, `Snack` o `Cena`).
* **`v_meals_app`:** lectura simplificada de platos, etiquetas e ingredientes para la API.

---

## 🛠️ Tecnología y Arquitectura

* **Framework API:** [FastAPI](https://fastapi.tiangolo.com/) (Python 3.10+)
* **Base de Datos:** [PostgreSQL](https://www.postgresql.org/) con controlador nativo `psycopg2` y cursor mapeado `RealDictCursor`.
* **Validación de Datos:** [Pydantic v2](https://docs.pydantic.dev/) para serialización, parsing y tipado estricto.
* **Entorno de Ejecución:** WSL2 (Ubuntu) / Linux.
* **Seguridad y Configuración:** `python-dotenv` para gestión aislada de credenciales.
* **Servidor ASGI:** Uvicorn con recarga en caliente (*Hot-Reload*).

---

## 📁 Estructura del Proyecto

```text
meal-planner/
├── app/
│   ├── main.py           # Crea la app FastAPI: CORS, errores y routers
│   ├── database.py       # Conexión a PostgreSQL (una por petición) y carga de .env
│   ├── errors.py         # Traduce errores de PostgreSQL a respuestas HTTP
│   ├── schemas.py        # Modelos Pydantic y valores permitidos (etiquetas, días, momentos)
│   ├── routers/          # Endpoints: meals.py y plans.py (planes, huecos y lista de la compra)
│   └── repositories/     # Consultas SQL: meals.py y plans.py (también las usa el seed)
├── database/
│   ├── meals_data.json   # Platos, descripciones, tags e ingredientes
│   ├── schema.sql        # Esquema completo para una base nueva
│   ├── migrations/       # Cambios para bases creadas con versiones anteriores
│   └── seed.py           # Script idempotente de ingesta de datos
├── frontend/             # Interfaz React + Vite + Tailwind (ver frontend/README.md)
├── tests/                # Tests unitarios (no necesitan base de datos)
├── database_schema.png   # Diagrama entidad-relación de la base de datos
├── .env.example          # Plantilla de variables de entorno requeridas
└── requirements.txt      # Dependencias de Python
```

---

## 🛡️ Políticas de Integridad y Transacciones

* **`ON DELETE CASCADE` (`meal_plan_items.plan_id`)**: Al eliminar un plan, sus asignaciones de comidas asociadas se borran automáticamente.
* **`ON DELETE RESTRICT` (`meal_plan_items.meal_id`)**: Impide la eliminación accidental de un plato de la base de datos si está siendo utilizado en un plan activo.
* **`UNIQUE (plan_id, day_of_week, meal_type)`**: Garantiza que no se pueda duplicar el mismo tipo de comida (ej. dos almuerzos) en un mismo día dentro del mismo plan.

---

## 🚀 Guía de Instalación y Configuración Local

### 1. Clonar el Repositorio
```bash
git clone https://github.com/TU_USUARIO/meal-planner.git
cd meal-planner
```

### 2. Crear y Activar el Entorno Virtual
```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Instalar Dependencias
```bash
pip install -r requirements.txt
```

### 4. Configurar Variables de Entorno
Crea un archivo `.env` en la raíz tomando como referencia `.env.example`:
```env
DB_NAME=meal_planner
DB_USER=postgres
DB_PASSWORD=tu_contraseña
DB_HOST=127.0.0.1
DB_PORT=5432
```
Opcionalmente, `CORS_ORIGINS` (orígenes del frontend separados por comas; por defecto `localhost:5173` y `localhost:4173`).

### 5. Preparar la Base de Datos

Para una base nueva:
```bash
psql -h 127.0.0.1 -U postgres -d meal_planner -f database/schema.sql
```

Si ya tenías una base creada con una versión anterior, aplica las migraciones que falten, en orden (`001`, `002`, `003`, `004`...):
```bash
psql -h 127.0.0.1 -U postgres -d meal_planner -f database/migrations/004_normalize_units.sql
```
La `004` unifica las unidades (`unidades` → `ud`, `cucharadas` → `cda`) para que la lista de la compra pueda sumarlas.

### 6. Cargar Datos Semilla de Ejemplo
```bash
python -m database.seed
```

### 7. Iniciar el Servidor de Desarrollo
```bash
uvicorn app.main:app --reload
```
Accede a la documentación interactiva de Swagger UI en **<http://127.0.0.1:8000/docs>**.

### 8. Iniciar el Frontend
```bash
cd frontend
npm install
npm run dev
```
Se abre en <http://localhost:5173>. Si la API no está en `http://127.0.0.1:8000`, copia `frontend/.env.example` a `frontend/.env` y ajusta `VITE_API_URL`.

### 9. Ejecutar los tests
```bash
python -m unittest discover -s tests
```

---

## 📌 Documentación de Endpoints API

### 🥗 Módulo de Comidas (`/meals`)

| Método | Endpoint | Descripción | Código HTTP |
| :--- | :--- | :--- | :--- |
| `GET` | `/meals` | Obtiene el catálogo, con filtro por etiqueta (`tag`) y límite (`limit`, por defecto 100, máx. 500) | `200 OK` |
| `GET` | `/meals/{meal_id}` | Obtiene los detalles de un plato por su ID desde `v_meals_app` | `200 OK` / `404` |
| `POST` | `/meals` | Registra un nuevo plato en el catálogo | `201 Created` / `422` |
| `PUT` | `/meals/{meal_id}` | Actualiza completamente un plato existente | `200 OK` / `404` / `422` |
| `DELETE` | `/meals/{meal_id}` | Elimina un plato y lo quita de los planes donde estuviera asignado | `200 OK` / `404` |

### 📅 Módulo de Planes Semanales (`/plans`)

| Método | Endpoint | Descripción | Código HTTP |
| :--- | :--- | :--- | :--- |
| `POST` | `/plans` | Crea un plan semanal vacío o con platos asignados (Transaccional) | `201 Created` / `400` / `422` |
| `GET` | `/plans` | Lista todos los planes registrados con desglose de días y platos | `200 OK` |
| `GET` | `/plans/{plan_id}` | Obtiene un plan semanal específico por su ID | `200 OK` / `404` |
| `PUT` | `/plans/{plan_id}` | Actualiza un plan y reemplaza de forma atómica sus asignaciones | `200 OK` / `400` / `404` / `422` |
| `DELETE` | `/plans/{plan_id}` | Elimina un plan y borra en cascada sus items | `200 OK` / `404` |
| `GET` | `/plans/{plan_id}/shopping-list` | Suma los ingredientes de todos los platos del plan (por nombre y unidad) | `200 OK` / `404` |
| `POST` | `/weekly-plan` | Asigna un plato a un hueco (`plan_id`, `day_of_week`, `meal_type`, `meal_id`) y reemplaza el anterior si ya está ocupado | `200 OK` / `400` / `404` |
| `DELETE` | `/weekly-plan/{item_id}` | Elimina una asignación individual del plan | `200 OK` / `404` |

---

## Próximos pasos

* [x] Generar listas de la compra a partir de los ingredientes de los platos asignados.
* [ ] Añadir autenticación y autorización de usuarios.