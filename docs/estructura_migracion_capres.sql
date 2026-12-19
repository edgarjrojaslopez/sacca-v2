-- ============================================================================
-- ESQUEMA DE BASE DE DATOS DEPURADO PARA MIGRACIÓN - CAPRES
-- Motor: MySQL / MariaDB (InnoDB, utf8mb4)
-- Descripción: Tablas maestras, operativas, financieras y contables seleccionadas
--              y saneadas desde la base de datos legacy (movedb_01).
-- ============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

-- ============================================================================
-- 1. CATÁLOGOS MAESTROS Y CONFIGURACIÓN
-- ============================================================================

CREATE TABLE `catestados` (
  `CodEstado` int(11) NOT NULL DEFAULT 0,
  `NomEstado` varchar(30) DEFAULT NULL,
  PRIMARY KEY (`CodEstado`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `catcapitanias` (
  `CodCapitania` int(11) NOT NULL DEFAULT 0,
  `NomCapitania` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`CodCapitania`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `catcargos` (
  `CodCargo` int(11) NOT NULL DEFAULT 0,
  `Denominacion` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`CodCargo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `tiponomina` (
  `CodigoTN` int(11) NOT NULL DEFAULT 0,
  `Descripcion` varchar(40) DEFAULT NULL,
  `Frecuencia` varchar(1) DEFAULT NULL,
  PRIMARY KEY (`CodigoTN`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `tipoprestamo` (
  `ClavePrestamo` int(11) NOT NULL DEFAULT 0,
  `ClaveNomina` varchar(5) DEFAULT NULL,
  `Descripcion` varchar(40) DEFAULT NULL,
  `CuentaIngreso` varchar(9) DEFAULT NULL,
  `CuentaContable` varchar(9) DEFAULT NULL,
  `CuentaInteresDiferido` varchar(9) DEFAULT NULL,
  `MinimasS` int(11) DEFAULT NULL,
  `MaximasS` int(11) DEFAULT NULL,
  `MinimasQ` int(11) DEFAULT NULL,
  `MaximasQ` int(11) DEFAULT NULL,
  `MinimosM` int(11) DEFAULT NULL,
  `MaximosM` int(11) DEFAULT NULL,
  `InteresAnual` decimal(10,4) DEFAULT 0.0000,
  `AfectaDisponibilidad` varchar(1) DEFAULT NULL,
  `ModoCalculo` varchar(1) DEFAULT NULL,
  `InteresAnticipado` varchar(1) DEFAULT NULL,
  `ReintegraInteres` varchar(1) DEFAULT NULL,
  `SumaCapInt` varchar(1) DEFAULT NULL,
  `Fiador` varchar(1) DEFAULT NULL,
  PRIMARY KEY (`ClavePrestamo`),
  KEY `idx_clave_nomina` (`ClaveNomina`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `tiporetiro` (
  `CodigoTipoRetiro` varchar(2) NOT NULL,
  `Descripcion` varchar(25) DEFAULT NULL,
  PRIMARY KEY (`CodigoTipoRetiro`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `motivoretiro` (
  `CodigoMotivo` varchar(2) NOT NULL,
  `Descripcion` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`CodigoMotivo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `tipoinstrumento` (
  `CodTipoInstrumento` varchar(3) NOT NULL,
  `Descripcion` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`CodTipoInstrumento`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `catbancos` (
  `CodigoBanco` varchar(3) NOT NULL,
  `NumeroCuenta` varchar(20) DEFAULT NULL,
  `Nombre` varchar(30) DEFAULT NULL,
  `CodContable` varchar(9) NOT NULL,
  `TipoCuenta` varchar(2) DEFAULT NULL,
  `FechaUltCon` datetime DEFAULT NULL,
  `SaldoI` decimal(18,2) DEFAULT 0.00,
  `SaldoA` decimal(18,2) DEFAULT 0.00,
  `AuxiliarContable` varchar(3) DEFAULT NULL,
  PRIMARY KEY (`CodigoBanco`, `CodContable`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `catproveedores` (
  `CodProveedor` varchar(3) NOT NULL DEFAULT '0',
  `NomProveedor` varchar(50) NOT NULL,
  `TelProveedor` varchar(50) DEFAULT NULL,
  `Fax` varchar(15) DEFAULT NULL,
  `Email` varchar(30) DEFAULT NULL,
  `Web` varchar(20) DEFAULT NULL,
  `Direccion` text DEFAULT NULL,
  `Contacto` varchar(40) DEFAULT NULL,
  `TelContacto` varchar(30) DEFAULT NULL,
  `RIF` varchar(15) DEFAULT NULL,
  `CodContable` varchar(20) DEFAULT NULL,
  `Proveedor` varchar(1) DEFAULT NULL,
  `NroCuentaATrasnferir` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`CodProveedor`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `catjuntas` (
  `NroJunta` int(11) NOT NULL DEFAULT 0,
  `FechaJunta` datetime DEFAULT NULL,
  `Observacion` varchar(100) DEFAULT NULL,
  `Estatus` varchar(1) DEFAULT NULL,
  `Origen` varchar(1) DEFAULT NULL,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL,
  PRIMARY KEY (`NroJunta`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `contadores` (
  `Id` int(11) NOT NULL AUTO_INCREMENT,
  `NroComprobante` int(11) DEFAULT NULL,
  `NroSolicitudP` int(11) DEFAULT NULL,
  `NroFianza` int(11) DEFAULT NULL,
  `Retiros` int(11) DEFAULT 0,
  `Bancos` int(11) DEFAULT 0,
  `FecUltimoCierreEmp` datetime DEFAULT NULL,
  `FecUltimoCierreObr` datetime DEFAULT NULL,
  `NroReintegro` int(11) DEFAULT 0,
  `Exposiciones` int(11) DEFAULT 0,
  `DesxMontepio` decimal(18,2) DEFAULT 0.00,
  `EdoCtaxEmail` varchar(1) DEFAULT NULL,
  `MasdeunRetiro` varchar(1) DEFAULT NULL,
  `DatosActuales` int(11) DEFAULT 0,
  `FechaEdoCuenta` datetime DEFAULT NULL,
  `NumTransferencia` int(11) DEFAULT 0,
  `NroSolicitudChequeTransferencia` int(11) DEFAULT 0,
  `PorPrestamos` int(11) DEFAULT 0,
  `PorRetiros` int(11) DEFAULT 0,
  `Junta` int(11) DEFAULT 0,
  `FechaEdoCuentaCAPRES` datetime DEFAULT NULL,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. GESTIÓN DE SOCIOS Y HABERES
-- ============================================================================

CREATE TABLE `socios` (
  `CodSocio` int(11) NOT NULL DEFAULT 0,
  `NombreCompleto` varchar(60) DEFAULT NULL,
  `Estatus` varchar(1) DEFAULT NULL,
  `NroCtaBanco` varchar(20) DEFAULT NULL,
  `Frecuencia` varchar(1) DEFAULT NULL,
  `CodigoTN` int(11) DEFAULT 0,
  `FechaIngreso` datetime DEFAULT NULL,
  `PorAporteS` decimal(10,4) DEFAULT 0.0000,
  `PorAporteP` decimal(10,4) DEFAULT 0.0000,
  `SaldoInicial` decimal(18,2) DEFAULT 0.00,
  `SaldoActual` decimal(18,2) DEFAULT 0.00,
  `FecUltimoPrestamo` datetime DEFAULT NULL,
  `Estado` int(11) DEFAULT 0,
  `Organismo` int(11) DEFAULT 0,
  `Telefonos` varchar(50) DEFAULT NULL,
  `CodInterno` bigint(20) DEFAULT 0,
  `FechaUltRecPago` datetime DEFAULT NULL,
  `MtoUltRecPago` decimal(18,2) DEFAULT 0.00,
  `FechaEgreso` datetime DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL,
  `UltimaModificacion` datetime DEFAULT NULL,
  `Email` varchar(50) DEFAULT NULL,
  `CodCargo` int(11) DEFAULT 0,
  `Usuario` varchar(4) DEFAULT NULL,
  `Pcname` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`CodSocio`),
  KEY `idx_cod_interno` (`CodInterno`),
  KEY `idx_estatus` (`Estatus`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `beneficiarios` (
  `IdBeneficiario` int(11) NOT NULL AUTO_INCREMENT,
  `CodSocio` int(11) NOT NULL DEFAULT 0,
  `CedulaBeneficiario` int(11) DEFAULT 0,
  `NombreBeneficiario` varchar(80) DEFAULT NULL,
  `Parentesco` varchar(1) DEFAULT NULL,
  `PorMonto` decimal(10,4) DEFAULT 0.0000,
  `Monto` decimal(18,2) DEFAULT 0.00,
  PRIMARY KEY (`IdBeneficiario`),
  KEY `idx_cod_socio` (`CodSocio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `alertas` (
  `IdRegistro` int(11) NOT NULL AUTO_INCREMENT,
  `CodSocio` int(11) DEFAULT 0,
  `Mensaje` varchar(250) DEFAULT NULL,
  `Activo` varchar(1) DEFAULT NULL,
  PRIMARY KEY (`IdRegistro`),
  KEY `idx_cod_socio` (`CodSocio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `aportes` (
  `IdAporte` bigint(20) NOT NULL AUTO_INCREMENT,
  `CodSocio` int(11) NOT NULL DEFAULT 0,
  `CodInterno` bigint(20) DEFAULT 0,
  `FecAporte` datetime DEFAULT NULL,
  `AporteS` decimal(18,2) DEFAULT 0.00,
  `AporteP` decimal(18,2) DEFAULT 0.00,
  `AporteV` decimal(18,2) DEFAULT 0.00,
  `SumaApo` decimal(18,2) DEFAULT 0.00,
  `Contabilizado` varchar(1) DEFAULT NULL,
  `FecCarga` datetime DEFAULT NULL,
  `Concepto` int(11) DEFAULT 0,
  PRIMARY KEY (`IdAporte`),
  KEY `idx_socio_fecha` (`CodSocio`, `FecAporte`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `retiros` (
  `NroRetiro` int(11) NOT NULL DEFAULT 0,
  `CodSocio` int(11) DEFAULT NULL,
  `CodInterno` varchar(8) DEFAULT NULL,
  `FecRetiro` datetime DEFAULT NULL,
  `MontoRetiro` decimal(18,2) DEFAULT 0.00,
  `CodigoTipoRetiro` varchar(2) DEFAULT NULL,
  `CodigoMotivo` varchar(2) DEFAULT NULL,
  `Cancelado` varchar(1) DEFAULT NULL,
  `CodBanco` int(11) DEFAULT 0,
  `NroCheque` varchar(12) DEFAULT NULL,
  `MontoCheque` decimal(18,2) DEFAULT 0.00,
  `Asiento` varchar(1) DEFAULT NULL,
  `FechaCheque` datetime DEFAULT NULL,
  `Anulado` varchar(1) DEFAULT NULL,
  `FecAnulacion` datetime DEFAULT NULL,
  `MontoRetiroAS` decimal(18,2) DEFAULT 0.00,
  `MontoRetiroAP` decimal(18,2) DEFAULT 0.00,
  `MontoRetiroAV` decimal(18,2) DEFAULT 0.00,
  `InteresDevuelto` decimal(18,2) DEFAULT 0.00,
  `ClavePrestamo` int(11) DEFAULT 0,
  `ReintegroCuotasDemas` decimal(18,2) DEFAULT 0.00,
  `MontoPrestamosACancelar` decimal(18,2) DEFAULT 0.00,
  `FormaDePago` varchar(2) DEFAULT NULL,
  `GastosAdm` decimal(18,2) DEFAULT 0.00,
  `Junta` int(11) DEFAULT 0,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL,
  `CodConBanco` varchar(12) DEFAULT NULL,
  PRIMARY KEY (`NroRetiro`),
  KEY `idx_socio` (`CodSocio`),
  KEY `idx_clave_prestamo` (`ClavePrestamo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `detsolicitudretiro` (
  `NroRetiro` int(11) NOT NULL,
  `CodSocio` int(11) DEFAULT 0,
  `CodInterno` bigint(20) DEFAULT 0,
  `TotalHaberes` decimal(18,2) DEFAULT 0.00,
  `OchentaPorciento` decimal(18,2) DEFAULT 0.00,
  `TotalDeuda` decimal(18,2) DEFAULT 0.00,
  `TotalDisponible` decimal(18,2) DEFAULT 0.00,
  PRIMARY KEY (`NroRetiro`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. PRÉSTAMOS, SOLICITUDES, AMORTIZACIÓN Y FIANZAS
-- ============================================================================

CREATE TABLE `solicitud` (
  `NroSolicitud` int(11) NOT NULL,
  `FecSolicitud` datetime DEFAULT NULL,
  `CodSocio` int(11) DEFAULT 0,
  `CodInterno` bigint(20) DEFAULT 0,
  `ClavePrestamo` int(11) DEFAULT 0,
  `Monto` decimal(18,2) DEFAULT 0.00,
  `FecInicio` datetime DEFAULT NULL,
  `FecFinaliza` datetime DEFAULT NULL,
  `NroCuotas` int(11) DEFAULT NULL,
  `MontoCuotas` decimal(18,2) DEFAULT 0.00,
  `CuotasEspeciales` int(11) DEFAULT 0,
  `TotalCuotas` int(11) DEFAULT 0,
  `IntCobAnticipado` decimal(18,2) DEFAULT 0.00,
  `IntCobAP` decimal(18,2) DEFAULT 0.00,
  `ComisionGda` decimal(18,2) DEFAULT 0.00,
  `PorInteres` decimal(10,4) DEFAULT 0.0000,
  `CodBanco` int(11) DEFAULT 0,
  `NroCheque` varchar(12) DEFAULT NULL,
  `MontoCheque` decimal(18,2) DEFAULT 0.00,
  `FechaCheque` datetime DEFAULT NULL,
  `MonRefinanciadoMedCor` decimal(18,2) DEFAULT 0.00,
  `MonRefinanciadoEqu` decimal(18,2) DEFAULT 0.00,
  `IntDevMedCor` decimal(18,2) DEFAULT 0.00,
  `IntDevEqu` decimal(18,2) DEFAULT 0.00,
  `Asiento` varchar(1) DEFAULT NULL,
  `Aprobado` varchar(1) DEFAULT NULL,
  `Anulado` varchar(1) DEFAULT NULL,
  `NombreCompleto` varchar(60) DEFAULT NULL,
  `Descripcion` varchar(40) DEFAULT NULL,
  `FormaDePago` varchar(2) DEFAULT NULL,
  `Junta` int(11) DEFAULT 0,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL,
  PRIMARY KEY (`NroSolicitud`),
  KEY `idx_socio` (`CodSocio`),
  KEY `idx_clave_prestamo` (`ClavePrestamo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `detsolicitudprestamo` (
  `NroSolicitud` int(11) NOT NULL,
  `CodSocio` int(11) DEFAULT 0,
  `CodInterno` bigint(20) DEFAULT 0,
  `TotalHaberes` decimal(18,2) DEFAULT 0.00,
  `OchentaPorciento` decimal(18,2) DEFAULT 0.00,
  `TotalDeuda` decimal(18,2) DEFAULT 0.00,
  `TotalDisponible` decimal(18,2) DEFAULT 0.00,
  PRIMARY KEY (`NroSolicitud`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `prestamos` (
  `CodSocio` int(11) NOT NULL,
  `ClavePrestamo` int(11) NOT NULL DEFAULT 0,
  `NroSolicitud` int(11) NOT NULL,
  `FecPrestamo` datetime NOT NULL,
  `FecInicio` datetime DEFAULT NULL,
  `FecFinaliza` datetime DEFAULT NULL,
  `MontoPrestamo` decimal(18,2) DEFAULT 0.00,
  `Descuento` decimal(18,2) DEFAULT 0.00,
  `NroCuotas` int(11) DEFAULT 0,
  `CuotasCanceladas` int(11) DEFAULT 0,
  `PorInteres` decimal(10,4) DEFAULT 0.0000,
  `SaldoPrestamo` decimal(18,2) DEFAULT 0.00,
  `IntCausado` decimal(18,2) DEFAULT 0.00,
  `IntCausadoAP` decimal(18,2) DEFAULT 0.00,
  `ComisionGda` decimal(18,2) DEFAULT 0.00,
  `Refinanciado` varchar(1) DEFAULT 'N',
  `NroSolicitudRefinancia` int(11) DEFAULT 0,
  `IntDevuelto` decimal(18,2) DEFAULT 0.00,
  `Cancelado` varchar(1) DEFAULT 'N',
  `FecCancelacion` datetime DEFAULT NULL,
  `FecUltimoCierre` datetime DEFAULT NULL,
  `CanceladoRetiro` varchar(1) DEFAULT 'N',
  `NroRetiro` int(11) DEFAULT 0,
  `Informatica` varchar(1) DEFAULT 'S',
  `CodInterno` bigint(20) DEFAULT 0,
  `CuotasEspeciales` int(11) DEFAULT 0,
  `Anulado` varchar(1) DEFAULT 'N',
  `FecAnulacion` datetime DEFAULT NULL,
  `Junta` int(11) DEFAULT 0,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  PRIMARY KEY (`CodSocio`, `ClavePrestamo`, `NroSolicitud`, `FecPrestamo`),
  KEY `idx_clave_prestamo` (`ClavePrestamo`),
  KEY `idx_nro_solicitud` (`NroSolicitud`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `amortizacion` (
  `NroSolicitud` int(11) NOT NULL DEFAULT 0,
  `Fecha` datetime NOT NULL,
  `NroCuotas` int(11) NOT NULL DEFAULT 0,
  `CodSocio` int(11) DEFAULT 0,
  `CodInterno` bigint(20) DEFAULT 0,
  `Saldo` decimal(18,2) DEFAULT 0.00,
  `SaldoFinal` decimal(18,2) DEFAULT 0.00,
  `InteresAmortizado` decimal(18,2) DEFAULT 0.00,
  `CapitalAmortizado` decimal(18,2) DEFAULT 0.00,
  `InteresAcum` decimal(18,2) DEFAULT 0.00,
  `CapitalAcum` decimal(18,2) DEFAULT 0.00,
  `Cobrado` varchar(1) DEFAULT NULL,
  `Reintegrado` varchar(1) DEFAULT NULL,
  `Anulado` varchar(1) DEFAULT NULL,
  `ClavePrestamo` int(11) DEFAULT 0,
  PRIMARY KEY (`NroSolicitud`, `Fecha`, `NroCuotas`),
  KEY `idx_clave_prestamo` (`ClavePrestamo`),
  KEY `idx_socio` (`CodSocio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `cuotasespeciales` (
  `IdCuotaEspecial` bigint(20) NOT NULL AUTO_INCREMENT,
  `NroSolicitud` int(11) DEFAULT NULL,
  `CodSocio` int(11) DEFAULT NULL,
  `MontoCuotaEsp` decimal(18,2) DEFAULT 0.00,
  `FechaCuotaEsp` datetime DEFAULT NULL,
  `Pagada` varchar(1) DEFAULT NULL,
  PRIMARY KEY (`IdCuotaEspecial`),
  KEY `idx_solicitud` (`NroSolicitud`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `fianzas` (
  `NroFianza` int(11) NOT NULL DEFAULT 0,
  `FecFianza` datetime DEFAULT NULL,
  `CodSocioFiador` int(11) DEFAULT 0,
  `CodSocioDeudor` int(11) DEFAULT 0,
  `MontoFianza` decimal(18,2) DEFAULT 0.00,
  `NroSolicitud` int(11) DEFAULT 0,
  `NombreCompletoFiador` varchar(50) DEFAULT NULL,
  `SaldoFianza` decimal(18,2) DEFAULT 0.00,
  `Junta` int(11) DEFAULT 0,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  PRIMARY KEY (`NroFianza`),
  KEY `idx_fiador` (`CodSocioFiador`),
  KEY `idx_deudor` (`CodSocioDeudor`),
  KEY `idx_solicitud` (`NroSolicitud`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `cancelaciones` (
  `CodBanco` varchar(3) NOT NULL,
  `NroDeposito` varchar(15) NOT NULL,
  `FecDeposito` datetime NOT NULL,
  `CuotasCanceladas` int(11) DEFAULT NULL,
  `CodSocio` int(11) DEFAULT NULL,
  `MontoCancelado` decimal(18,2) DEFAULT 0.00,
  `IntDevuelto` decimal(18,2) DEFAULT 0.00,
  `NroSolicitud` int(11) DEFAULT NULL,
  `ClavePrestamo` varchar(5) DEFAULT NULL,
  PRIMARY KEY (`CodBanco`, `NroDeposito`, `FecDeposito`),
  KEY `idx_socio` (`CodSocio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `reintegros` (
  `NroReintegro` int(11) NOT NULL DEFAULT 0,
  `CodSocio` int(11) DEFAULT NULL,
  `ClavePrestamo` varchar(5) DEFAULT NULL,
  `FecReintegro` datetime DEFAULT NULL,
  `MontoReintegro` decimal(18,2) DEFAULT 0.00,
  `CodMotivoReintegro` varchar(2) DEFAULT NULL,
  `Cancelado` varchar(1) DEFAULT NULL,
  `CodBanco` int(11) DEFAULT 0,
  `NroCheque` int(11) DEFAULT 0,
  `MontoCheque` decimal(18,2) DEFAULT 0.00,
  `Asiento` varchar(1) DEFAULT NULL,
  `FechaCheque` datetime DEFAULT NULL,
  `Anulado` varchar(1) DEFAULT NULL,
  PRIMARY KEY (`NroReintegro`),
  KEY `idx_socio` (`CodSocio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `detreintegros` (
  `IdDetReintegro` bigint(20) NOT NULL AUTO_INCREMENT,
  `NroReintegro` int(11) DEFAULT 0,
  `CodSocio` int(11) DEFAULT NULL,
  `Clave` varchar(5) DEFAULT NULL,
  `DesClave` varchar(50) DEFAULT NULL,
  `MontoReintegro` decimal(18,2) DEFAULT 0.00,
  PRIMARY KEY (`IdDetReintegro`),
  KEY `idx_reintegro` (`NroReintegro`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `intdiferido` (
  `IdIntDiferido` bigint(20) NOT NULL AUTO_INCREMENT,
  `NroSolicitud` int(11) DEFAULT NULL,
  `CalculoAno` int(11) DEFAULT 0,
  `NroCuotas` int(11) DEFAULT NULL,
  `MonIntDiferido` decimal(18,2) DEFAULT 0.00,
  PRIMARY KEY (`IdIntDiferido`),
  KEY `idx_solicitud` (`NroSolicitud`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. NÓMINAS, DESCUENTOS Y DIVIDENDOS
-- ============================================================================

CREATE TABLE `nominarecibida` (
  `FechaNomina` datetime NOT NULL,
  `PerteneceA` varchar(1) NOT NULL,
  `MesSemana` int(11) NOT NULL DEFAULT 0,
  `Cancelada` varchar(1) DEFAULT NULL,
  `NomBanco` varchar(30) DEFAULT NULL,
  `NumeroDeposito` varchar(15) DEFAULT NULL,
  `NumeroCheque` varchar(15) DEFAULT NULL,
  `MontoCheque` decimal(18,2) DEFAULT 0.00,
  `Monto` decimal(18,2) DEFAULT 0.00,
  `FechaCancelacion` datetime DEFAULT NULL,
  `NombreArchivo` varchar(60) DEFAULT NULL,
  `NumComprobante` bigint(20) DEFAULT 0,
  `FechaCarga` datetime DEFAULT NULL,
  PRIMARY KEY (`FechaNomina`, `PerteneceA`, `MesSemana`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `descuentose` (
  `IdDescuentoE` bigint(20) NOT NULL AUTO_INCREMENT,
  `CodSocio` int(11) DEFAULT 0,
  `ClavePrestamo` varchar(5) DEFAULT NULL,
  `Quincena` int(11) DEFAULT NULL,
  `NroCuotas` int(11) DEFAULT NULL,
  `CuotasPagadas` int(11) DEFAULT NULL,
  `FecDescuento` datetime DEFAULT NULL,
  `Monto` decimal(18,2) DEFAULT 0.00,
  `TipoMov` varchar(1) DEFAULT NULL,
  `TipoTransaccion` varchar(1) DEFAULT NULL,
  `Contabilizado` varchar(1) DEFAULT NULL,
  PRIMARY KEY (`IdDescuentoE`),
  KEY `idx_socio` (`CodSocio`),
  KEY `idx_clave_prestamo` (`ClavePrestamo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `descuentoso` (
  `IdDescuentoO` bigint(20) NOT NULL AUTO_INCREMENT,
  `CodSocio` int(11) DEFAULT 0,
  `ClavePrestamo` varchar(5) DEFAULT NULL,
  `Semana` int(11) DEFAULT NULL,
  `NroCuotas` int(11) DEFAULT NULL,
  `CuotasPagadas` int(11) DEFAULT NULL,
  `FecDescuento` datetime DEFAULT NULL,
  `Monto` decimal(18,2) DEFAULT 0.00,
  PRIMARY KEY (`IdDescuentoO`),
  KEY `idx_socio` (`CodSocio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `variacionesnomina` (
  `CodSocio` int(11) NOT NULL DEFAULT 0,
  `Porcentaje` int(11) DEFAULT 0,
  `Accion` varchar(1) NOT NULL,
  `Mes` int(11) DEFAULT 0,
  `Ano` int(11) DEFAULT 0,
  PRIMARY KEY (`CodSocio`, `Accion`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `dividendos` (
  `AnoD` int(11) NOT NULL DEFAULT 0,
  `MontoRepartido` decimal(18,2) DEFAULT 0.00,
  `Factor` decimal(14,8) DEFAULT 0.00000000,
  PRIMARY KEY (`AnoD`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `detdividendos` (
  `Ano` int(11) NOT NULL DEFAULT 0,
  `Mes` int(11) NOT NULL DEFAULT 0,
  `CodSocio` int(11) NOT NULL,
  `SumaAportesS` decimal(18,2) DEFAULT 0.00,
  `SumaAportesP` decimal(18,2) DEFAULT 0.00,
  `Retiros` decimal(18,2) DEFAULT 0.00,
  `Interes` decimal(18,2) DEFAULT 0.00,
  `SaldoMes` decimal(18,2) DEFAULT 0.00,
  PRIMARY KEY (`Ano`, `Mes`, `CodSocio`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `pagodividendos` (
  `CodSocio` int(11) NOT NULL,
  `AnoD` int(11) NOT NULL DEFAULT 0,
  `CodBanco` varchar(3) DEFAULT NULL,
  `NroCheque` int(11) DEFAULT 0,
  `MontoCheque` decimal(18,2) DEFAULT 0.00,
  `Cheque` varchar(1) DEFAULT NULL,
  PRIMARY KEY (`CodSocio`, `AnoD`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. CONTABILIDAD, TESORERÍA Y PROVEEDORES
-- ============================================================================

CREATE TABLE `catcuentas` (
  `CodContable` varchar(9) NOT NULL,
  `CodPrimerAux` varchar(3) NOT NULL,
  `CodContableAux` varchar(8) NOT NULL,
  `DesCuenta` varchar(200) DEFAULT NULL,
  `SInicial` decimal(18,2) DEFAULT 0.00,
  `SdB01` decimal(18,2) DEFAULT 0.00,
  `SdB02` decimal(18,2) DEFAULT 0.00,
  `SdB03` decimal(18,2) DEFAULT 0.00,
  `SdB04` decimal(18,2) DEFAULT 0.00,
  `SdB05` decimal(18,2) DEFAULT 0.00,
  `SdB06` decimal(18,2) DEFAULT 0.00,
  `SdB07` decimal(18,2) DEFAULT 0.00,
  `SdB08` decimal(18,2) DEFAULT 0.00,
  `SdB09` decimal(18,2) DEFAULT 0.00,
  `SdB10` decimal(18,2) DEFAULT 0.00,
  `SdB11` decimal(18,2) DEFAULT 0.00,
  `SdB12` decimal(18,2) DEFAULT 0.00,
  `Shb01` decimal(18,2) DEFAULT 0.00,
  `Shb02` decimal(18,2) DEFAULT 0.00,
  `Shb03` decimal(18,2) DEFAULT 0.00,
  `Shb04` decimal(18,2) DEFAULT 0.00,
  `Shb05` decimal(18,2) DEFAULT 0.00,
  `Shb06` decimal(18,2) DEFAULT 0.00,
  `Shb07` decimal(18,2) DEFAULT 0.00,
  `Shb08` decimal(18,2) DEFAULT 0.00,
  `Shb09` decimal(18,2) DEFAULT 0.00,
  `Shb10` decimal(18,2) DEFAULT 0.00,
  `Shb11` decimal(18,2) DEFAULT 0.00,
  `Shb12` decimal(18,2) DEFAULT 0.00,
  `TipoCuenta` varchar(2) DEFAULT NULL,
  `SaldoAnterior` decimal(18,2) DEFAULT 0.00,
  `CtaTitulo` varchar(1) DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL,
  `CodigoCompleto` varchar(20) DEFAULT NULL,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  PRIMARY KEY (`CodContable`, `CodPrimerAux`, `CodContableAux`),
  KEY `idx_codigo_completo` (`CodigoCompleto`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `catcomprobantes` (
  `NumComprobante` varchar(30) NOT NULL DEFAULT '0',
  `Procesado` varchar(1) DEFAULT NULL,
  `FechaComprobante` datetime NOT NULL,
  `FechaRegistro` datetime DEFAULT NULL,
  `Ajuste` varchar(1) DEFAULT NULL,
  `Observacion` text DEFAULT NULL,
  `TotalDebe` decimal(18,2) DEFAULT 0.00,
  `TotalHaber` decimal(18,2) DEFAULT 0.00,
  `AnoProceso` int(11) NOT NULL DEFAULT 0,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  `NumComproAnt` varchar(15) DEFAULT NULL,
  PRIMARY KEY (`NumComprobante`, `FechaComprobante`, `AnoProceso`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `detcomprobante` (
  `NumComprobante` varchar(30) NOT NULL,
  `NroLinea` int(11) NOT NULL DEFAULT 0,
  `CodContable` varchar(20) DEFAULT NULL,
  `NumDocumento` varchar(15) DEFAULT NULL,
  `TipoDocumento` varchar(2) DEFAULT NULL,
  `FechaMovimiento` datetime NOT NULL,
  `Descripcion` text DEFAULT NULL,
  `Monto` decimal(18,2) DEFAULT 0.00,
  `DesCuenta` varchar(200) DEFAULT NULL,
  `Oper` varchar(1) DEFAULT NULL,
  `Cerrado` varchar(1) DEFAULT NULL,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL,
  PRIMARY KEY (`NumComprobante`, `NroLinea`, `FechaMovimiento`),
  KEY `idx_cod_contable` (`CodContable`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `detbancos` (
  `IdMovBanco` bigint(20) NOT NULL AUTO_INCREMENT,
  `CodigoBanco` varchar(3) DEFAULT NULL,
  `FechaDocumento` datetime DEFAULT NULL,
  `TipoMovimiento` varchar(2) DEFAULT NULL,
  `NumeroDocumento` varchar(15) DEFAULT NULL,
  `Monto` decimal(18,2) NOT NULL DEFAULT 0.00,
  `Descripcion` text DEFAULT NULL,
  `Conciliado` varchar(1) DEFAULT NULL,
  `Transito` varchar(1) DEFAULT NULL,
  `Asiento` varchar(1) DEFAULT NULL,
  `NumComprobante` varchar(30) DEFAULT NULL,
  `Anulado` varchar(1) DEFAULT NULL,
  `FechaAnulacion` datetime DEFAULT NULL,
  `Origen` varchar(3) DEFAULT NULL,
  `CodConBanco` varchar(12) DEFAULT NULL,
  PRIMARY KEY (`IdMovBanco`),
  KEY `idx_banco_fecha` (`CodigoBanco`, `FechaDocumento`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `catconciliacion` (
  `IdConciliacion` bigint(20) NOT NULL AUTO_INCREMENT,
  `CodigoBanco` varchar(3) DEFAULT NULL,
  `FechaDocumento` datetime DEFAULT NULL,
  `TipoMovimiento` varchar(2) DEFAULT NULL,
  `NumeroDocumento` varchar(15) DEFAULT NULL,
  `Monto` decimal(18,2) NOT NULL DEFAULT 0.00,
  `Descripcion` text DEFAULT NULL,
  `Conciliado` varchar(1) DEFAULT NULL,
  `Transito` varchar(1) DEFAULT NULL,
  `Asiento` varchar(1) DEFAULT NULL,
  `NumComprobante` varchar(30) DEFAULT NULL,
  `Anulado` varchar(1) DEFAULT NULL,
  `FechaAnulacion` datetime DEFAULT NULL,
  `Origen` varchar(3) DEFAULT NULL,
  `CodConBanco` varchar(12) DEFAULT NULL,
  PRIMARY KEY (`IdConciliacion`),
  KEY `idx_banco_doc` (`CodigoBanco`, `NumeroDocumento`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `catemisionchetrans` (
  `NroSolicitudChequeTransferencia` int(11) NOT NULL DEFAULT 0,
  `NroDocumento` varchar(15) DEFAULT NULL,
  `CodigoBanco` varchar(3) DEFAULT NULL,
  `FechaCheque` datetime DEFAULT NULL,
  `Beneficiario` varchar(150) DEFAULT NULL,
  `CedulaRif` varchar(50) DEFAULT NULL,
  `MontoCheque` decimal(18,2) DEFAULT 0.00,
  `Concepto` text DEFAULT NULL,
  `NroCuentaATransferir` varchar(20) DEFAULT NULL,
  `Contabilizado` varchar(1) DEFAULT NULL,
  `Tipo` varchar(2) DEFAULT NULL,
  `Anulado` varchar(1) DEFAULT NULL,
  PRIMARY KEY (`NroSolicitudChequeTransferencia`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `detchequetransferencia` (
  `NroSolicitudChequeTransferencia` int(11) NOT NULL DEFAULT 0,
  `NroLinea` int(11) NOT NULL DEFAULT 0,
  `CodContable` varchar(20) DEFAULT NULL,
  `DesCuenta` varchar(100) DEFAULT NULL,
  `TipoOperacion` varchar(1) DEFAULT NULL,
  `Monto` decimal(18,2) DEFAULT 0.00,
  `Anulado` varchar(1) DEFAULT NULL,
  PRIMARY KEY (`NroSolicitudChequeTransferencia`, `NroLinea`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `catcolocaciones` (
  `IdColocacion` int(11) NOT NULL AUTO_INCREMENT,
  `CodigoBanco` int(11) DEFAULT 0,
  `RefBancaria` varchar(20) DEFAULT NULL,
  `FecColocacion` datetime DEFAULT NULL,
  `FecVencimiento` datetime DEFAULT NULL,
  `CodTipoInstrumento` varchar(3) DEFAULT NULL,
  `MontoColocacion` decimal(18,2) DEFAULT 0.00,
  `Tasa` decimal(10,4) DEFAULT 0.0000,
  `Estatus` varchar(1) DEFAULT NULL,
  `RefOriginal` varchar(20) DEFAULT NULL,
  `FactorCapitalizacion` int(11) DEFAULT 0,
  `Plazo` int(11) DEFAULT 0,
  `MontoInteres` decimal(18,2) DEFAULT 0.00,
  PRIMARY KEY (`IdColocacion`),
  KEY `idx_ref_bancaria` (`RefBancaria`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `detproveedores` (
  `IdDetProveedor` bigint(20) NOT NULL AUTO_INCREMENT,
  `CodProveedor` varchar(3) DEFAULT NULL,
  `Descripcion` text DEFAULT NULL,
  `Monto` decimal(18,2) DEFAULT 0.00,
  `Iva` decimal(18,2) DEFAULT 0.00,
  `MontoTotal` decimal(18,2) DEFAULT 0.00,
  `TipoDocumento` varchar(2) DEFAULT NULL,
  `NumeroDocumento` varchar(20) DEFAULT NULL,
  `FechaDocumento` datetime DEFAULT NULL,
  `Estatus` varchar(1) DEFAULT NULL,
  `FecPago` datetime DEFAULT NULL,
  `CodigoBanco` varchar(3) DEFAULT NULL,
  `NumCheque` varchar(12) DEFAULT NULL,
  `SaldoActualPorPagar` decimal(18,2) DEFAULT 0.00,
  `TipoOperacion` varchar(1) DEFAULT NULL,
  `PartidaContable` varchar(30) DEFAULT NULL,
  `FormaDePago` varchar(2) DEFAULT NULL,
  PRIMARY KEY (`IdDetProveedor`),
  KEY `idx_proveedor` (`CodProveedor`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `mesescerrados` (
  `Ano` int(11) NOT NULL DEFAULT 0,
  `Mes` int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (`Ano`, `Mes`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `anocerrados` (
  `Id` int(11) NOT NULL AUTO_INCREMENT,
  `AnoCerrado` int(11) DEFAULT NULL,
  PRIMARY KEY (`Id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6. SEGURIDAD Y AUDITORÍA
-- ============================================================================

CREATE TABLE `usuarios` (
  `Codigo` int(11) NOT NULL AUTO_INCREMENT,
  `Usuario` varchar(20) DEFAULT NULL,
  `NombreUsuario` varchar(70) DEFAULT NULL,
  `Contrasena` varchar(255) DEFAULT NULL,
  `Administrador` varchar(1) DEFAULT NULL,
  `Permisos` varchar(1) DEFAULT NULL,
  PRIMARY KEY (`Codigo`),
  UNIQUE KEY `uk_usuario` (`Usuario`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `permisologia` (
  `IdPermiso` int(11) NOT NULL AUTO_INCREMENT,
  `Usuario` varchar(20) DEFAULT NULL,
  `Modulo` varchar(15) DEFAULT NULL,
  `Incluir` tinyint(1) DEFAULT 0,
  `Modificar` tinyint(1) DEFAULT 0,
  `Eliminar` tinyint(1) DEFAULT 0,
  `Consultar` tinyint(1) DEFAULT 0,
  `Reportes` tinyint(1) DEFAULT 0,
  PRIMARY KEY (`IdPermiso`),
  KEY `idx_usuario_modulo` (`Usuario`, `Modulo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `auditoria` (
  `Nro` int(11) NOT NULL AUTO_INCREMENT,
  `Usuario` varchar(50) DEFAULT NULL,
  `Modulo` varchar(50) DEFAULT NULL,
  `Submodulo` varchar(50) DEFAULT NULL,
  `Programa` varchar(50) DEFAULT NULL,
  `NombrePc` varchar(50) DEFAULT NULL,
  `Fecha` datetime DEFAULT NULL,
  PRIMARY KEY (`Nro`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `auditoriadet` (
  `IdAuditoriaDet` bigint(20) NOT NULL AUTO_INCREMENT,
  `NroAuditoria` varchar(50) DEFAULT NULL,
  `Usuario` varchar(50) DEFAULT NULL,
  `Modulo` varchar(50) DEFAULT NULL,
  `Submodulo` varchar(50) DEFAULT NULL,
  `Programa` varchar(50) DEFAULT NULL,
  `NombrePc` varchar(50) DEFAULT NULL,
  `Accion` text DEFAULT NULL,
  `Fecha` datetime DEFAULT NULL,
  PRIMARY KEY (`IdAuditoriaDet`),
  KEY `idx_nro_auditoria` (`NroAuditoria`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
