# Especificación de Software (SDD): Sistema Integral de Administración de Caja de Ahorros (Venezuela)

## 1. Visión General y Contexto del Dominio
* **Nombre del Proyecto:** CoreCajaVE (Sistema de Gestión de Cajas de Ahorro y Previsión Social).
* **Propósito:** Proveer una plataforma web full-stack para automatizar la administración contable, operativa y financiera de una Caja de Ahorros en Venezuela, alineada con la normativa vigente (SUDECA - Superintendencia de Cajas de Ahorro).
* **Particularidades del Dominio Venezolano:**
  * **Manejo Bimonetario e Indexación:** Registro simultáneo en Bolívares (`VES`) y Dólares Estadounidenses (`USD` / Unidad de Cuenta) con historial diario de tasa oficial del Banco Central de Venezuela (`BCV`) para el cálculo de revalorización de haberes, cuotas de préstamos indexados y estados de cuenta.
  * **Estructura de Haberes:** Separación estricta entre *Aporte Socio* (deducción de nómina), *Aporte Patronal* (contribución del empleador) y *Ahorro Voluntario/Extraordinario*.
  * **Identificación:** Soporte nativo para cédulas de identidad venezolanas (`V-`, `E-`) y RIF (`J-`, `G-`, `V-`).

---

## 2. Stack Tecnológico Recomendado
* **Frontend:** Next.js (App Router) + TypeScript + Tailwind CSS + Shadcn/UI + TanStack Query + Zod.
* **Backend:** Node.js (NestJS o Next.js Route Handlers / Server Actions) o Python (FastAPI) con arquitectura limpia/hexagonal.
* **Base de Datos:** MySQL 8+ (uso estricto de tipo `DECIMAL(18, 4)` para cálculos monetarios; **prohibido** el uso de `FLOAT`/`DOUBLE`).
* **ORM:** Prisma o Drizzle ORM.
* **Autenticación y Seguridad:** Auth.js / JWT con Refresh Tokens, RBAC (Control de Acceso Basado en Roles) y 2FA opcional para roles administrativos.
* **Generación de Reportes:** PDFKit / React-PDF (Estados de cuenta, planillas de solicitud) y SheetJS / ExcelJS (Carga y descarga de lotes de nómina).

---

## 3. Roles y Permisos (RBAC)
1. **Socio (Asociado):** Consulta de saldos (VES y USD), descarga de estado de cuenta, simulación y solicitud de préstamos, solicitud de retiro parcial/total de haberes, actualización de datos de perfil y beneficiarios.
2. **Bancos (Operaciones Bancarias):** Carga de archivos de nómina (aportes y descuentos), registro de tasa BCV diaria, conciliación de pagos recibidos (transferencias, Pago Móvil, Zelle/efectivo), emisión de comprobantes de egreso.
3. **Consejo de Administración (Aprobador):** Revisión, aprobación o rechazo de solicitudes de préstamos y retiros de haberes según disponibilidad de haberes y estatutos.
4. **Consejo de Vigilancia (Auditor):** Acceso de solo lectura a todos los libros, bitácora de auditoría (`AuditLog`), movimientos contables y dictámenes.
5. **Super Administrador:** Gestión de usuarios, roles, parámetros del sistema (tasas de interés, porcentajes máximos de préstamo, estatutos) y respaldo.

---

## 4. Modelo de Datos (Esquema Relacional Core)

### 4.1. `users` y `members` (Socios)
* `id`: UUID (PK)
* `national_id`: VARCHAR(15) UNIQUE (Ej: `V-12345678`)
* `employee_code`: VARCHAR(20) UNIQUE (Ficha de nómina)
* `full_name`: VARCHAR(150)
* `email`: VARCHAR(150) UNIQUE
* `phone`: VARCHAR(20)
* `hire_date`: DATE (Fecha de ingreso a la empresa/institución)
* `membership_date`: DATE (Fecha de ingreso a la caja de ahorros)
* `status`: ENUM (`ACTIVE`, `SUSPENDED`, `RETIRED`, `DECEASED`)
* `bank_account`: VARCHAR(20) (Cuenta bancaria nacional 20 dígitos para abonos)
* `monthly_salary_ves`: DECIMAL(18, 4) (Sueldo base referencial para cálculo de capacidad de pago)

### 4.2. `exchange_rates` (Tasas BCV)
* `id`: SERIAL (PK)
* `currency_pair`: VARCHAR(10) (Default: `USD/VES`)
* `rate`: DECIMAL(18, 6) (Ej: `45.823400`)
* `effective_date`: DATE UNIQUE
* `source`: VARCHAR(50) (Ej: `BCV_OFICIAL`, `MANUAL`)
* `created_by`: UUID (FK -> `users.id`)

### 4.3. `savings_accounts` (Cuenta Individual de Haberes)
* `id`: UUID (PK)
* `member_id`: UUID UNIQUE (FK -> `members.id`)
* `member_contribution_ves`: DECIMAL(18, 4) (Acumulado Aporte Socio)
* `employer_contribution_ves`: DECIMAL(18, 4) (Acumulado Aporte Patronal)
* `voluntary_savings_ves`: DECIMAL(18, 4) (Ahorro Voluntario)
* `dividends_ves`: DECIMAL(18, 4) (Excedentes / Dividendos repartidos)
* `blocked_amount_ves`: DECIMAL(18, 4) (Monto bloqueado por fianzas o garantía de préstamos activos)
* `updated_at`: TIMESTAMP

### 4.4. `savings_ledger` (Libro Mayor de Movimientos de Haberes)
* `id`: UUID (PK)
* `account_id`: UUID (FK -> `savings_accounts.id`)
* `transaction_type`: ENUM (`MEMBER_CONTRIBUTION`, `EMPLOYER_CONTRIBUTION`, `VOLUNTARY_DEPOSIT`, `PARTIAL_WITHDRAWAL`, `TOTAL_WITHDRAWAL`, `LOAN_GUARANTEE_LOCK`, `LOAN_GUARANTEE_RELEASE`, `DIVIDEND_CREDIT`)
* `amount_ves`: DECIMAL(18, 4)
* `exchange_rate_applied`: DECIMAL(18, 6)
* `amount_usd_ref`: DECIMAL(18, 4)
* `reference_code`: VARCHAR(50) (Nro. de lote de nómina, referencia bancaria o ID de préstamo)
* `description`: TEXT
* `transaction_date`: DATE
* `created_at`: TIMESTAMP

### 4.5. `loan_types` (Catálogo de Préstamos)
* `id`: UUID (PK)
* `name`: VARCHAR(100) (Ej: `Corto Plazo`, `Mediano Plazo`, `Especial / Salud`, `Vehículo`)
* `max_installments`: INT (Plazo máximo en meses o quincenas)
* `annual_interest_rate`: DECIMAL(5, 2) (Ej: `12.00`%)
* `max_haberes_percentage`: DECIMAL(5, 2) (Ej: `80.00`% de disponibilidad de haberes)
* `is_indexed_to_usd`: BOOLEAN (Define si el saldo insoluto se indexa a tasa BCV)
* `requires_guarantors`: BOOLEAN

### 4.6. `loans` (Préstamos) y `loan_installments` (Tabla de Amortización)
* `loans`: `id`, `member_id`, `loan_type_id`, `principal_ves`, `principal_usd`, `disbursement_rate`, `interest_rate`, `term_count`, `frequency` (`BIWEEKLY`, `MONTHLY`), `status` (`PENDING`, `APPROVED`, `REJECTED`, `ACTIVE`, `PAID`, `DEFAULTED`), `approved_by`, `disbursed_at`.
* `loan_installments`: `id`, `loan_id`, `installment_number`, `due_date`, `principal_due_usd`, `interest_due_usd`, `total_due_usd`, `paid_amount_ves`, `paid_rate`, `status` (`PENDING`, `PAID`, `OVERDUE`).

### 4.7. `audit_logs` (Trazabilidad Inmutable)
* `id`: BIGSERIAL (PK)
* `user_id`: UUID
* `action`: VARCHAR(100)
* `entity_name`: VARCHAR(50)
* `entity_id`: VARCHAR(50)
* `old_values`: JSONB
* `new_values`: JSONB
* `ip_address`: VARCHAR(45)
* `created_at`: TIMESTAMP

---

## 5. Reglas de Negocio Críticas (Invariantes)

1. **Disponibilidad de Haberes (Regla del 80%):**
   * Un socio solo puede solicitar préstamos o retiros parciales sobre su **Saldo Disponible**, calculado como:
     $$\text{Saldo Disponible} = (\text{Aporte Socio} + \text{Aporte Patronal} + \text{Ahorro Voluntario}) \times 0.80 - \text{Monto Bloqueado}$$
2. **Antigüedad Mínima:**
   * Para solicitar préstamos regulares o retiros parciales, el socio debe tener al menos **6 meses** de antigüedad ininterrumpida en la Caja de Ahorros (`membership_date`). Excepciones configurables para préstamos de emergencia/salud.
3. **Capacidad de Endeudamiento (Descuento por Nómina):**
   * La sumatoria de las cuotas de todos los préstamos vigentes más el aporte obligatorio mensual no puede superar el **35% - 40%** del ingreso mensual reportado del socio (`monthly_salary_ves`).
4. **Indexación y Valor de Cuenta (BCV):**
   * Si un préstamo tiene `is_indexed_to_usd = true`, la cuota se calcula en USD según el sistema de amortización francés (cuota nivelada) y al momento del cobro (por nómina o taquilla) se convierte a `VES` multiplicando por la `exchange_rate` vigente a la fecha de corte o pago.
5. **Integridad Contable (Doble Partida / Inmutabilidad):**
   * Ningún registro en `savings_ledger` puede ser eliminado ni modificado (`DELETE`/`UPDATE` prohibidos a nivel de aplicación y trigger de BD). Toda corrección debe realizarse mediante un asiento de **reverso / ajuste** debidamente auditado.

---

## 6. Módulos Funcionales y Endpoints API (REST / RPC)

### 6.1. Módulo de Tasas y Configuración (`/api/v1/settings`)
* `GET /exchange-rates/latest`: Obtiene la tasa BCV activa del día.
* `POST /exchange-rates`: Registra la tasa oficial BCV (con validación de fecha única).

### 6.2. Módulo de Socios y Haberes (`/api/v1/members`)
* `GET /members/:id/statement`: Devuelve resumen de haberes (VES y su equivalente en USD a tasa del día), monto bloqueado, disponibilidad neta y últimos movimientos.
* `GET /members/:id/statement/pdf`: Genera y descarga el Estado de Cuenta oficial en formato PDF con código QR de verificación.

### 6.3. Módulo de Procesamiento de Nómina (`/api/v1/payroll`)
* `POST /payroll/upload-preview`: Recibe archivo `.xlsx` o `.csv` enviado por RRHH de la empresa patronal (columnas: `cedula`, `aporte_socio`, `aporte_patronal`, `abono_prestamo`). Valida existencia de socios, cuadre de totales y diferencias.
* `POST /payroll/commit`: Ejecuta una transacción atómica (`ACID`) que acredita los aportes en `savings_ledger`, actualiza `savings_accounts` y marca las cuotas correspondientes en `loan_installments` como `PAID`.

### 6.4. Módulo de Préstamos (`/api/v1/loans`)
* `POST /loans/simulate`: Calcula tabla de amortización preliminar según monto, plazo, tipo de préstamo y tasa BCV actual.
* `POST /loans/apply`: Crea solicitud de préstamo validando antigüedad, disponibilidad del 80% y capacidad de pago.
* `PATCH /loans/:id/review`: Permite al Consejo de Administración aprobar (bloqueando automáticamente la garantía en `blocked_amount_ves`) o rechazar con motivo obligatorio.

### 6.5. Módulo de Retiros (`/api/v1/withdrawals`)
* `POST /withdrawals/request`: Solicitud de retiro parcial (hasta el porcentaje permitido por estatutos, usualmente 75%-80% cada 6 o 12 meses) o retiro total (por renuncia/jubilación, cruzando deuda pendiente de préstamos contra haberes totales).

---

## 7. Requisitos No Funcionales y Criterios de Aceptación (SDD)

1. **Precisión Decimal:** Todas las operaciones aritméticas en el backend deben ejecutarse con librerías de precisión arbitraria (`Decimal.js` / `Big.js` en JS o `Decimal` en Python) y redondeo bancario (`ROUND_HALF_UP` a 2 decimales para emisión de pagos y 4 para saldos internos).
2. **Atomicidad en Lotes:** Si durante el `POST /payroll/commit` falla la inserción del registro #450 de 500, toda la operación debe hacer `ROLLBACK` completo sin dejar saldos a medias.
3. **UX/UI Adaptada:**
   * Selector global visible en el encabezado que muestre: `Tasa BCV Vigente: Bs. XX,XX / USD` y un interruptor rápido para visualizar tarjetas y tablas en `VES` o `USD`.
   * Diseño responsivo (Mobile-First) pensado para que los socios consulten desde sus teléfonos.
4. **Criterios de Aceptación (Gherkin / BDD para pruebas automatizadas):**
   * **Escenario 1 (Solicitud válida):** *Dado* un socio activo con 12 meses de antigüedad y Bs. 10.000 en haberes sin bloqueos, *Cuando* solicita un préstamo por Bs. 7.000, *Entonces* el sistema permite crear la solicitud en estado `PENDING`.
   * **Escenario 2 (Exceso de disponibilidad):** *Dado* el mismo socio con Bs. 10.000 en haberes, *Cuando* intenta solicitar Bs. 8.500 (85%), *Entonces* el sistema rechaza la petición con error `422 Unprocessable Entity` indicando el límite máximo del 80% (Bs. 8.000).
   * **Escenario 3 (Liquidación por Retiro Total):** *Dado* un socio con Bs. 20.000 en haberes y un préstamo activo con saldo deudor de Bs. 5.000, *Cuando* se procesa su retiro total por egreso de la empresa, *Entonces* el sistema descuenta automáticamente los Bs. 5.000 para saldar el préstamo y genera un neto a pagar de Bs. 15.000.

---

## 8. Plan de Implementación por Fases (Roadmap SDD)
* **Fase 1 (Fundación):** Configuración de proyecto, esquema MySQL, autenticación RBAC, CRUD de socios y módulo de tasa BCV.
* **Fase 2 (Core de Haberes y Nómina):** Libro mayor inmutable (`savings_ledger`), carga masiva de archivos de nómina con validación previa y generación de Estado de Cuenta PDF.
* **Fase 3 (Motor de Préstamos y Retiros):** Simulador de amortización, flujo de aprobación del Consejo de Administración, bloqueo de garantías y cruce de cuentas en retiros.
* **Fase 4 (Auditoría y Contabilidad):** Módulo de Consejo de Vigilancia, exportación de asientos contables (Plan de Cuentas SUDECA) y pruebas E2E de invariantes financieras.