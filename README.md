# Daviloncho — Planificador de Comidas

Aplicación full-stack para gestionar un catálogo de recetas, organizar planes semanales y generar automáticamente listas de la compra consolidadas con **React**, **FastAPI** y **PostgreSQL**.

---

## Funcionalidades

- **Inicio:** resumen del plan activo, accesos rápidos y sugerencias del recetario.
- **Catálogo de platos:** crear, editar, eliminar y buscar platos (sin distinguir acentos) filtrando por etiquetas (`Desayuno`, `Comida/Cena`, `Snack`, `Ligero`, `Alba`, `Guarniciones`), con ingredientes y cantidades normalizadas (`g`, `kg`, `ml`, `l`, `ud`, `cda`).
- **Planificador semanal:** múltiples planes guardados, asignación de platos por día y momento (`Desayuno`, `Almuerzo`, `Guarniciones`, `Snack`, `Cena`) y generación de **planes aleatorios** respetando las etiquetas de cada momento del día.
- **Lista de la compra:** suma automática de ingredientes por nombre y unidad (`amount × servings`) a partir del plan seleccionado, artículos extra locales, persistencia de casillas marcadas en `localStorage` y copia al portapapeles lista para compartir.

---

## Arquitectura y Flujo de Datos

![Arquitectura y flujo de datos de Daviloncho](architecture_diagram.jpg)

La aplicación se divide en tres capas desacopladas:

1. **Frontend (`frontend/`):** SPA en React 19 + Vite + Tailwind CSS v4. Los componentes consultan el estado a través de hooks (`useResource`, `useMeals`, `usePlans`, `useActivePlan`) y una capa HTTP sobre Axios (`src/api/`). El plan activo, los artículos extra y el estado de compra se guardan en `localStorage`.
2. **Backend (`app/`):** API REST con FastAPI y Pydantic v2. `app/main.py` configura CORS y el manejo centralizado de errores (`app/errors.py`), los routers validan la entrada con `app/schemas.py` y delegan el SQL en `app/repositories/`. Cada petición recibe una conexión de `app/database.py` con `commit`/`rollback` automático.
3. **Base de datos (`database/`):** PostgreSQL con integridad referencial, la vista `v_meals_app` para lectura directa de platos con etiquetas e ingredientes en JSON, y un script de carga inicial (`seed.py`) que reutiliza los esquemas y repositorios del backend.

---

## Modelo de Datos

![Esquema de la base de datos](database_schema.png)

- **`meals`:** platos del catálogo (nombre y descripción).
- **`tags` y `meal_tags`:** clasificación de platos mediante etiquetas permitidas (`CHECK`).
- **`ingredients` y `meal_ingredients`:** ingredientes con cantidad y unidad por plato.
- **`meal_plans` y `meal_plan_items`:** planes semanales y sus huecos (`UNIQUE (plan_id, day_of_week, meal_type)`).
- **`v_meals_app`:** vista de lectura que agrupa cada plato con su array de etiquetas y sus ingredientes en formato JSON.

Políticas de integridad principales:
- Al borrar un plan (`meal_plans`), sus asignaciones (`meal_plan_items`) se borran en cascada (`ON DELETE CASCADE`).
- No puede haber dos platos en el mismo día y momento dentro de un mismo plan (`unique_meal_slot_per_day`).

---

## Estructura del Proyecto

```text
meal-planner/
├── app/
│   ├── main.py                  # Entrada FastAPI: CORS, errores y routers
│   ├── database.py              # Conexión PostgreSQL (1 por petición) y carga de .env
│   ├── errors.py                # Traducción de errores de PostgreSQL a HTTP
│   ├── schemas.py               # Modelos Pydantic, tipos literales y normalización de unidades
│   ├── routers/
│   │   ├── meals.py             # Endpoints /meals
│   │   └── plans.py             # Endpoints /plans, /weekly-plan y shopping-list
│   └── repositories/
│       ├── meals.py             # Consultas SQL de platos, etiquetas e ingredientes
│       └── plans.py             # Consultas SQL de planes, huecos y lista de la compra
├── database/
│   ├── schema.sql               # Esquema completo para instalaciones nuevas
│   ├── migrations/              # Migraciones incrementales (001 a 004)
│   ├── meals_data.json          # Catálogo semilla de platos
│   └── seed.py                  # Carga inicial idempotente (usa schemas y repos)
├── frontend/
│   ├── src/
│   │   ├── App.jsx              # Navegación y layout principal
│   │   ├── constants.js         # Días, momentos, etiquetas y unidades
│   │   ├── api/                 # Cliente Axios (client.js, meals.js, plans.js)
│   │   ├── hooks/               # useResource y useAppData
│   │   ├── lib/                 # Persistencia local y utilidades de texto
│   │   └── components/          # HomePage, WeeklyPlan, MealsList, MealFormModal, ShoppingList y ui/
│   ├── .env.example             # Plantilla para VITE_API_URL
│   └── package.json
├── tests/                       # Tests unitarios (sin necesidad de BD)
├── serve.sh                     # Compila frontend y levanta toda la app en 1 puerto (red Wi-Fi)
├── architecture_diagram.jpg     # Diagrama de arquitectura y flujo de datos
├── database_schema.png          # Diagrama entidad-relación
├── .env.example                 # Variables de entorno del backend
└── requirements.txt             # Dependencias Python
```

---

## Puesta en Marcha en Local

### Requisitos

- Python 3.10+
- Node.js 20+
- PostgreSQL 14+

### 1. Backend y entorno virtual

```bash
git clone https://github.com/DavidMarArjJaen/meal-planner.git
cd meal-planner
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Crea `.env` a partir de `.env.example`:

```env
DB_NAME=meal_planner
DB_USER=postgres
DB_PASSWORD=tu_contraseña
DB_HOST=127.0.0.1
DB_PORT=5432
# Opcional: orígenes permitidos por CORS separados por comas
# CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

### 2. Base de datos y datos iniciales

Para una base nueva:

```bash
psql -h 127.0.0.1 -U postgres -d meal_planner -f database/schema.sql
python -m database.seed
```

Si ya tienes una base de una versión anterior, aplica las migraciones pendientes en orden desde `database/migrations/` (por ejemplo, `004_normalize_units.sql` para unificar `unidades` → `ud` y `cucharadas` → `cda`):

```bash
psql -h 127.0.0.1 -U postgres -d meal_planner -f database/migrations/004_normalize_units.sql
```

### 3. Arrancar la API

```bash
uvicorn app.main:app --reload
```

- API: <http://127.0.0.1:8000>
- Documentación interactiva (Swagger UI): <http://127.0.0.1:8000/docs>

### 4. Arrancar el Frontend (modo desarrollo)

```bash
cd frontend
npm install
npm run dev
```

- Aplicación web: <http://localhost:5173>
- Si la API corre en otra URL, copia `frontend/.env.example` a `frontend/.env` y define `VITE_API_URL`.

### 5. Modo red local (Wi-Fi en un único puerto)

Para acceder desde otros dispositivos de tu red Wi-Fi (móvil, tablet u otro PC) sin levantar Vite ni configurar CORS:

```bash
./serve.sh
```

Compila `frontend/dist` y deja que FastAPI sirva tanto la interfaz como la API en `0.0.0.0:8000` (usa `./serve.sh --no-build` si no has modificado el frontend).

- **Linux / macOS:** abre `http://<IP_LOCAL>:8000` desde cualquier dispositivo de la misma Wi-Fi.
- **Windows con WSL2:** si WSL2 usa modo NAT, activa `networkingMode=mirrored` en `C:\Users\<tu_usuario>\.wslconfig` (recomendado) o crea un reenvío temporal con `netsh interface portproxy`, y permite el puerto `8000` en el Firewall de Windows.

### 6. Tests y validación

```bash
# Tests unitarios del backend
python -m unittest discover -s tests

# Lint y build de producción del frontend
cd frontend && npm run lint && npm run build
```

---

## Referencia de la API

### Estado

| Método | Endpoint | Descripción | Códigos |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Comprueba que el servidor está activo | `200` |
| `GET` | `/` | Sirve el frontend compilado (`frontend/dist`) si existe, o devuelve el estado JSON | `200` |

### Platos (`/meals`)

| Método | Endpoint | Descripción | Códigos |
| :--- | :--- | :--- | :--- |
| `GET` | `/meals` | Lista platos desde `v_meals_app` (`tag` opcional, `limit` 1–500, por defecto 100) | `200` |
| `GET` | `/meals/{meal_id}` | Obtiene el detalle de un plato por ID | `200` / `404` |
| `POST` | `/meals` | Crea un plato con sus etiquetas e ingredientes | `201` / `422` |
| `PUT` | `/meals/{meal_id}` | Actualiza un plato y reemplaza sus etiquetas e ingredientes | `200` / `404` / `422` |
| `DELETE` | `/meals/{meal_id}` | Elimina un plato y lo retira de los planes donde esté asignado | `200` / `404` |

### Planes y Lista de la Compra (`/plans`, `/weekly-plan`)

| Método | Endpoint | Descripción | Códigos |
| :--- | :--- | :--- | :--- |
| `GET` | `/plans` | Lista todos los planes con sus platos asignados | `200` |
| `GET` | `/plans/{plan_id}` | Obtiene un plan concreto por ID | `200` / `404` |
| `POST` | `/plans` | Crea un plan semanal vacío o con platos (transaccional) | `201` / `400` / `422` |
| `PUT` | `/plans/{plan_id}` | Actualiza un plan y reemplaza sus asignaciones de forma atómica | `200` / `400` / `404` / `422` |
| `DELETE` | `/plans/{plan_id}` | Elimina un plan y sus asignaciones en cascada | `200` / `404` |
| `GET` | `/plans/{plan_id}/shopping-list` | Consolida y suma los ingredientes de todos los platos del plan | `200` / `404` |
| `POST` | `/weekly-plan` | Asigna o reemplaza el plato de un hueco (`plan_id`, `day_of_week`, `meal_type`, `meal_id`, `servings`) | `200` / `400` / `404` / `422` |
| `DELETE` | `/weekly-plan/{item_id}` | Quita una asignación individual del plan | `200` / `404` |

---

## Stack Tecnológico

- **Frontend:** React 19, Vite 8, Tailwind CSS v4, Axios, Lucide React
- **Backend:** FastAPI, Uvicorn, Pydantic v2, psycopg2 (`RealDictCursor`), python-dotenv
- **Base de datos:** PostgreSQL

---

## Próximos pasos sugeridos

- [ ] Unificar el sistema visual entre la portada (`HomePage`) y el resto de vistas.
- [ ] Sincronizar los artículos extra y casillas marcadas de la lista de la compra en PostgreSQL (en lugar de `localStorage`).
- [ ] Permitir editar raciones (`servings`) y nombre/descripción de un plan desde la interfaz.
- [ ] Añadir autenticación y soporte multiusuario.
