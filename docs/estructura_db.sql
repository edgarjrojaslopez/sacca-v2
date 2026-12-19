-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 28-11-2026 a las 10:31:03
-- Versión del servidor: 10.11.19-MariaDB
-- Versión de PHP: 8.5.13

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `movedb_01`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `alertas`
--

CREATE TABLE `alertas` (
  `IdRegistro` int(11) NOT NULL,
  `CodSocio` int(11) DEFAULT 0,
  `Mensaje` varchar(250) DEFAULT NULL,
  `Activo` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `amortizacion`
--

CREATE TABLE `amortizacion` (
  `NroSolicitud` int(11) NOT NULL DEFAULT 0,
  `Fecha` datetime NOT NULL,
  `NroCuotas` int(11) NOT NULL DEFAULT 0,
  `CodSocio` int(11) DEFAULT 0,
  `CodInterno` int(11) DEFAULT 0,
  `Saldo` double DEFAULT 0,
  `SaldoFinal` double DEFAULT 0,
  `InteresAmortizado` double DEFAULT 0,
  `CapitalAmortizado` double DEFAULT 0,
  `InteresAcum` double DEFAULT 0,
  `CapitalAcum` double DEFAULT 0,
  `Cobrado` varchar(1) DEFAULT NULL,
  `Reintergrado` varchar(1) DEFAULT NULL,
  `Anulado` varchar(1) DEFAULT NULL,
  `ClavePrestamo` int(11) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `amortizacioninteres`
--

CREATE TABLE `amortizacioninteres` (
  `NumComprobante` double NOT NULL DEFAULT 0,
  `NroLinea` int(11) NOT NULL DEFAULT 0,
  `CodContable` varchar(16) DEFAULT NULL,
  `NumDocumento` varchar(15) DEFAULT NULL,
  `TipoDocumento` varchar(2) DEFAULT 'DP',
  `FechaMovimiento` datetime NOT NULL,
  `Descripcion` longtext DEFAULT NULL,
  `Monto` double DEFAULT NULL,
  `Oper` varchar(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `amortizacion_faltante_30052024`
--

CREATE TABLE `amortizacion_faltante_30052024` (
  `NroSolicitud` double DEFAULT NULL,
  `Fecha` datetime DEFAULT NULL,
  `NroCuotas` double DEFAULT NULL,
  `CodSocio` double DEFAULT NULL,
  `CodInterno` double DEFAULT NULL,
  `Saldo` double DEFAULT NULL,
  `SaldoFinal` varchar(255) DEFAULT NULL,
  `InteresAmortizado` double DEFAULT NULL,
  `CapitalAmortizado` double DEFAULT NULL,
  `InteresAcum` double DEFAULT NULL,
  `CapitalAcum` double DEFAULT NULL,
  `Cobrado` varchar(255) DEFAULT NULL,
  `Reintergrado` varchar(255) DEFAULT NULL,
  `Anulado` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `analitico`
--

CREATE TABLE `analitico` (
  `Numero` int(11) DEFAULT 0,
  `Fecha` datetime DEFAULT NULL,
  `Descripcion` varchar(40) DEFAULT NULL,
  `Debe` double DEFAULT 0,
  `Haber` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `anocerrados`
--

CREATE TABLE `anocerrados` (
  `Id` int(11) NOT NULL,
  `AnoCerrado` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `aportes`
--

CREATE TABLE `aportes` (
  `CodSocio` int(11) NOT NULL DEFAULT 0,
  `codInterno` int(11) DEFAULT 0,
  `FecAporte` datetime DEFAULT NULL,
  `AporteS` double DEFAULT 0,
  `AporteP` double DEFAULT 0,
  `AporteV` double DEFAULT 0,
  `SumaAPo` double DEFAULT 0,
  `Contabilizado` varchar(1) DEFAULT NULL,
  `FecCarga` datetime DEFAULT NULL,
  `CONCEPTO` int(11) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `auditoria`
--

CREATE TABLE `auditoria` (
  `Nro` int(11) NOT NULL,
  `usuario` varchar(50) DEFAULT NULL,
  `modulo` varchar(50) DEFAULT NULL,
  `SUBMODULO` varchar(50) DEFAULT NULL,
  `programa` varchar(50) DEFAULT NULL,
  `nombrepc` varchar(50) DEFAULT NULL,
  `Fecha` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `auditoriadet`
--

CREATE TABLE `auditoriadet` (
  `NROAUDITORIA` varchar(50) DEFAULT NULL,
  `usuario` varchar(50) DEFAULT NULL,
  `modulo` varchar(50) DEFAULT NULL,
  `SUBMODULO` varchar(50) DEFAULT NULL,
  `programa` varchar(50) DEFAULT NULL,
  `nombrepc` varchar(50) DEFAULT NULL,
  `ACCION` longtext DEFAULT NULL,
  `Fecha` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `balancec`
--

CREATE TABLE `balancec` (
  `CodContable` varchar(16) NOT NULL,
  `Grupo` varchar(2) DEFAULT NULL,
  `DesCuenta` varchar(50) DEFAULT NULL,
  `SaldoAnt` double DEFAULT NULL,
  `AcuDebe` double DEFAULT NULL,
  `AcuHaber` double DEFAULT NULL,
  `Desde` datetime DEFAULT NULL,
  `Hasta` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `balanceg`
--

CREATE TABLE `balanceg` (
  `NIVEL1` varchar(1) DEFAULT NULL,
  `NIVEL2` varchar(2) DEFAULT NULL,
  `NIVEL3` varchar(3) DEFAULT NULL,
  `NIVEL4` varchar(5) DEFAULT NULL,
  `NIVEL5` varchar(7) DEFAULT NULL,
  `NIVEL6` varchar(9) DEFAULT NULL,
  `N1` varchar(50) DEFAULT NULL,
  `N2` varchar(50) DEFAULT NULL,
  `N3` varchar(50) DEFAULT NULL,
  `N4` varchar(50) DEFAULT NULL,
  `N5` varchar(50) DEFAULT NULL,
  `N6` varchar(50) DEFAULT NULL,
  `CODIGO` varchar(9) NOT NULL,
  `CodPrimerAux` varchar(3) NOT NULL,
  `CodContableAux` varchar(8) NOT NULL,
  `DESCRIP` varchar(50) DEFAULT NULL,
  `SALDOANT` double DEFAULT 0,
  `MOVMESDEB` double DEFAULT 0,
  `MOVMESHAB` double DEFAULT 0,
  `SALDOACT` double DEFAULT 0,
  `TipoCuenta` varchar(2) DEFAULT NULL,
  `CODIGOCOMPLETO` varchar(20) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `beneficiarios`
--

CREATE TABLE `beneficiarios` (
  `CodSocio` int(11) DEFAULT 0,
  `CedulaBenefirciario` int(11) DEFAULT 0,
  `NombreBenefirciario` varchar(80) DEFAULT NULL,
  `Parentesco` varchar(1) DEFAULT NULL,
  `PorMonto` double DEFAULT 0,
  `Monto` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `cancelaciones`
--

CREATE TABLE `cancelaciones` (
  `CodBanco` varchar(3) NOT NULL,
  `NroDeposito` varchar(15) NOT NULL,
  `FecDeposito` datetime NOT NULL,
  `CuotasCanceladas` int(11) DEFAULT NULL,
  `CodSocio` int(11) DEFAULT NULL,
  `MontoCancelado` double DEFAULT 0,
  `IntDevuelto` double DEFAULT NULL,
  `NroSolicitud` int(11) DEFAULT NULL,
  `ClavePrestamo` varchar(5) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `capitalizacion`
--

CREATE TABLE `capitalizacion` (
  `CodSocio` int(11) NOT NULL DEFAULT 0,
  `CodInterno` int(11) DEFAULT 0,
  `DIV06` varchar(50) DEFAULT NULL,
  `DIV07` double DEFAULT 0,
  `DIV08` double DEFAULT 0,
  `DIV09` double DEFAULT 0,
  `DIV10` double DEFAULT 0,
  `DIV11` double DEFAULT 0,
  `DIV12` double DEFAULT 0,
  `DIV13` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `catbancos`
--

CREATE TABLE `catbancos` (
  `CodigoBanco` varchar(3) NOT NULL,
  `NumeroCuenta` varchar(20) DEFAULT NULL,
  `Nombre` varchar(30) DEFAULT NULL,
  `CodContable` varchar(9) NOT NULL,
  `TipoCuenta` varchar(2) DEFAULT NULL,
  `FechaUltCon` datetime DEFAULT NULL,
  `SaldoI` double DEFAULT NULL,
  `SaldoA` double DEFAULT NULL,
  `AuxiliarContable` varchar(3) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `catcapitanias`
--

CREATE TABLE `catcapitanias` (
  `CodCapitania` int(11) NOT NULL DEFAULT 0,
  `NomCapitania` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `catcargos`
--

CREATE TABLE `catcargos` (
  `CodCargo` int(11) NOT NULL DEFAULT 0,
  `Denominacion` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `catcolocaciones`
--

CREATE TABLE `catcolocaciones` (
  `CodigoBanco` int(11) DEFAULT 0,
  `RefBancaria` varchar(20) DEFAULT NULL,
  `FecColocacion` datetime DEFAULT NULL,
  `FecVencimiento` datetime DEFAULT NULL,
  `CodTipoInstrumento` varchar(3) DEFAULT NULL,
  `MontoColocacion` double DEFAULT 0,
  `Tasa` double DEFAULT NULL,
  `Estatus` varchar(1) DEFAULT NULL,
  `RefOriginal` varchar(20) DEFAULT NULL,
  `FactorCapitalizacion` int(11) DEFAULT 0,
  `Plazo` int(11) DEFAULT 0,
  `MontoInteres` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `catcomprobantes`
--

CREATE TABLE `catcomprobantes` (
  `NumComprobante` varchar(30) NOT NULL DEFAULT '0',
  `Procesado` varchar(1) DEFAULT NULL,
  `FechaComprobante` datetime NOT NULL,
  `FechaRegistro` datetime DEFAULT NULL,
  `Ajuste` varchar(1) DEFAULT NULL,
  `Observacion` longtext DEFAULT NULL,
  `TotalDebe` double DEFAULT 0,
  `TotalHaber` double DEFAULT 0,
  `AnoProceso` int(11) NOT NULL DEFAULT 0,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  `NumComproAnt` varchar(15) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `catcomprobantes_2024`
--

CREATE TABLE `catcomprobantes_2024` (
  `NumComprobante` varchar(30) NOT NULL DEFAULT '0',
  `Procesado` varchar(1) DEFAULT NULL,
  `FechaComprobante` datetime NOT NULL,
  `FechaRegistro` datetime DEFAULT NULL,
  `Ajuste` varchar(1) DEFAULT NULL,
  `Observacion` longtext DEFAULT NULL,
  `TotalDebe` double DEFAULT 0,
  `TotalHaber` double DEFAULT 0,
  `AnoProceso` int(11) NOT NULL DEFAULT 0,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  `NumComproAnt` varchar(15) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `catconciliacion`
--

CREATE TABLE `catconciliacion` (
  `CodigoBanco` varchar(3) DEFAULT NULL,
  `FechaDocumento` datetime DEFAULT NULL,
  `TipoMovimiento` varchar(2) DEFAULT NULL,
  `NumeroDocumento` varchar(15) DEFAULT NULL,
  `Monto` double NOT NULL DEFAULT 0,
  `Descripcion` longtext DEFAULT NULL,
  `Conciliado` varchar(1) DEFAULT NULL,
  `Transito` varchar(1) DEFAULT NULL,
  `Asiento` varchar(1) DEFAULT NULL,
  `Numcomprobante` varchar(30) DEFAULT NULL,
  `Anulado` varchar(1) DEFAULT NULL,
  `FechaAnulacion` datetime DEFAULT NULL,
  `Origen` varchar(3) DEFAULT NULL,
  `CODCONBANCO` varchar(12) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `catcuentas`
--

CREATE TABLE `catcuentas` (
  `CodContable` varchar(9) NOT NULL,
  `CodPrimerAux` varchar(3) NOT NULL,
  `CodContableAux` varchar(8) NOT NULL,
  `DesCuenta` varchar(200) DEFAULT NULL,
  `SInicial` double DEFAULT 0,
  `SdB01` double DEFAULT 0,
  `SdB02` double DEFAULT 0,
  `SdB03` double DEFAULT 0,
  `SdB04` double DEFAULT 0,
  `SdB05` double DEFAULT 0,
  `SdB06` double DEFAULT 0,
  `SdB07` double DEFAULT 0,
  `SdB08` double DEFAULT 0,
  `SdB09` double DEFAULT 0,
  `SdB10` double DEFAULT 0,
  `SdB11` double DEFAULT 0,
  `SdB12` double DEFAULT 0,
  `Shb01` double DEFAULT 0,
  `Shb02` double DEFAULT 0,
  `Shb03` double DEFAULT 0,
  `Shb04` double DEFAULT 0,
  `Shb05` double DEFAULT 0,
  `Shb06` double DEFAULT 0,
  `Shb07` double DEFAULT 0,
  `Shb08` double DEFAULT 0,
  `Shb09` double DEFAULT 0,
  `Shb10` double DEFAULT 0,
  `Shb11` double DEFAULT 0,
  `Shb12` double DEFAULT 0,
  `TipoCuenta` varchar(2) DEFAULT NULL,
  `SaldoAnterior` double DEFAULT 0,
  `CtaTitulo` varchar(1) DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL,
  `CodigoCompleto` varchar(20) DEFAULT NULL,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `catcuentas1`
--

CREATE TABLE `catcuentas1` (
  `CodContable` varchar(9) NOT NULL,
  `CodPrimerAux` varchar(3) NOT NULL,
  `CodContableAux` varchar(8) NOT NULL,
  `DesCuenta` varchar(200) DEFAULT NULL,
  `SInicial` double DEFAULT 0,
  `SdB01` double DEFAULT 0,
  `SdB02` double DEFAULT 0,
  `SdB03` double DEFAULT 0,
  `SdB04` double DEFAULT 0,
  `SdB05` double DEFAULT 0,
  `SdB06` double DEFAULT 0,
  `SdB07` double DEFAULT 0,
  `SdB08` double DEFAULT 0,
  `SdB09` double DEFAULT 0,
  `SdB10` double DEFAULT 0,
  `SdB11` double DEFAULT 0,
  `SdB12` double DEFAULT 0,
  `Shb01` double DEFAULT 0,
  `Shb02` double DEFAULT 0,
  `Shb03` double DEFAULT 0,
  `Shb04` double DEFAULT 0,
  `Shb05` double DEFAULT 0,
  `Shb06` double DEFAULT 0,
  `Shb07` double DEFAULT 0,
  `Shb08` double DEFAULT 0,
  `Shb09` double DEFAULT 0,
  `Shb10` double DEFAULT 0,
  `Shb11` double DEFAULT 0,
  `Shb12` double DEFAULT 0,
  `TipoCuenta` varchar(2) DEFAULT NULL,
  `SaldoAnterior` double DEFAULT 0,
  `CtaTitulo` varchar(1) DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL,
  `CodigoCompleto` varchar(20) DEFAULT NULL,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `catcuentas_enruque`
--

CREATE TABLE `catcuentas_enruque` (
  `CodContable` varchar(9) NOT NULL,
  `CodPrimerAux` varchar(3) NOT NULL,
  `CodContableAux` varchar(8) NOT NULL,
  `DesCuenta` varchar(200) DEFAULT NULL,
  `SInicial` double DEFAULT 0,
  `SdB01` double DEFAULT 0,
  `SdB02` double DEFAULT 0,
  `SdB03` double DEFAULT 0,
  `SdB04` double DEFAULT 0,
  `SdB05` double DEFAULT 0,
  `SdB06` double DEFAULT 0,
  `SdB07` double DEFAULT 0,
  `SdB08` double DEFAULT 0,
  `SdB09` double DEFAULT 0,
  `SdB10` double DEFAULT 0,
  `SdB11` double DEFAULT 0,
  `SdB12` double DEFAULT 0,
  `Shb01` double DEFAULT 0,
  `Shb02` double DEFAULT 0,
  `Shb03` double DEFAULT 0,
  `Shb04` double DEFAULT 0,
  `Shb05` double DEFAULT 0,
  `Shb06` double DEFAULT 0,
  `Shb07` double DEFAULT 0,
  `Shb08` double DEFAULT 0,
  `Shb09` double DEFAULT 0,
  `Shb10` double DEFAULT 0,
  `Shb11` double DEFAULT 0,
  `Shb12` double DEFAULT 0,
  `TipoCuenta` varchar(2) DEFAULT NULL,
  `SaldoAnterior` double DEFAULT 0,
  `CtaTitulo` varchar(1) DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL,
  `CodigoCompleto` varchar(20) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `catemisionchetrans`
--

CREATE TABLE `catemisionchetrans` (
  `NroSolicitudChequeTransferencia` int(11) NOT NULL DEFAULT 0,
  `NroDocumento` varchar(15) DEFAULT NULL,
  `CodigoBanco` varchar(3) DEFAULT NULL,
  `FechaCheque` datetime DEFAULT NULL,
  `Beneficiario` varchar(150) DEFAULT NULL,
  `CedulaRif` varchar(50) DEFAULT NULL,
  `MontoCheque` double DEFAULT 0,
  `Concepto` longtext DEFAULT NULL,
  `NroCuentaATrasnferir` varchar(20) DEFAULT NULL,
  `Contabilizado` varchar(1) DEFAULT NULL,
  `Tipo` varchar(2) DEFAULT NULL,
  `Anulado` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `catestados`
--

CREATE TABLE `catestados` (
  `CodEstado` int(11) NOT NULL DEFAULT 0,
  `NomEstado` varchar(30) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `catjuntas`
--

CREATE TABLE `catjuntas` (
  `NroJunta` double NOT NULL DEFAULT 0,
  `FechaJunta` datetime DEFAULT NULL,
  `Observacion` varchar(100) DEFAULT NULL,
  `Estatus` varchar(1) DEFAULT NULL,
  `Origen` varchar(1) DEFAULT NULL,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `catpagos`
--

CREATE TABLE `catpagos` (
  `CodigoBanco` int(11) DEFAULT 0,
  `RefBancaria` varchar(20) DEFAULT NULL,
  `NroDocumento` varchar(20) DEFAULT NULL,
  `FecRecepcion` datetime DEFAULT NULL,
  `MesCorrespondiente` varchar(50) DEFAULT NULL,
  `AnoCorrespondiente` varchar(30) DEFAULT NULL,
  `MontoRecibido` double DEFAULT NULL,
  `DiasPagados` double DEFAULT NULL,
  `Estatus` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `catproveedores`
--

CREATE TABLE `catproveedores` (
  `CodProveedor` varchar(3) NOT NULL DEFAULT '0',
  `NomProveedor` varchar(50) NOT NULL,
  `TelProveedor` varchar(50) DEFAULT NULL,
  `Fax` varchar(15) DEFAULT NULL,
  `Email` varchar(30) DEFAULT NULL,
  `Web` varchar(20) DEFAULT NULL,
  `Direccion` longtext DEFAULT NULL,
  `Contacto` varchar(40) DEFAULT NULL,
  `TelContacto` varchar(30) DEFAULT NULL,
  `RIF` varchar(15) DEFAULT NULL,
  `CodContable` varchar(20) DEFAULT NULL,
  `Proveedor` varchar(1) DEFAULT NULL,
  `NroCuentaATrasnferir` varchar(20) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `cierres`
--

CREATE TABLE `cierres` (
  `CodSocio` int(11) DEFAULT NULL,
  `ClavePrestamo` varchar(2) DEFAULT NULL,
  `Descuento` double DEFAULT NULL,
  `DescuentoRecibido` double DEFAULT 0,
  `CuotasCanceladasOld` double DEFAULT NULL,
  `CuotasCanceladasNew` varchar(50) DEFAULT NULL,
  `SaldoPrestamoOld` double DEFAULT NULL,
  `SaldoPrestamoNew` double DEFAULT NULL,
  `Diferencia` varchar(1) DEFAULT NULL,
  `NroSolicitud` int(11) DEFAULT NULL,
  `FecUltimoCierre` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `codigos`
--

CREATE TABLE `codigos` (
  `CODCARGO` int(11) DEFAULT 0,
  `CARGO` varchar(100) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `consolidado`
--

CREATE TABLE `consolidado` (
  `CodSocio` int(11) NOT NULL DEFAULT 0,
  `NombreCompleto` varchar(100) DEFAULT NULL,
  `SumaDeAporteS` double DEFAULT 0,
  `SumaDeAporteP` double DEFAULT 0,
  `SumaDeAporteV` double DEFAULT 0,
  `Corto` double DEFAULT 0,
  `Mediano` double DEFAULT 0,
  `Largo` double DEFAULT 0,
  `Especial` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `contadores`
--

CREATE TABLE `contadores` (
  `NroComprobante` int(11) DEFAULT NULL,
  `NroSolicitudP` int(11) DEFAULT NULL,
  `NroFianza` int(11) DEFAULT NULL,
  `Retiros` int(11) DEFAULT 0,
  `Bancos` int(11) DEFAULT 0,
  `FecUltimoCierreEmp` datetime DEFAULT NULL,
  `FecUltimoCierreObr` datetime DEFAULT NULL,
  `NroReintegro` int(11) DEFAULT 0,
  `Exposiciones` int(11) DEFAULT 0,
  `DesxMontepio` double DEFAULT 0,
  `EdoCtaxEmail` varchar(1) DEFAULT NULL,
  `MasdeunRetiro` varchar(1) DEFAULT NULL,
  `DatosActuales` int(11) DEFAULT 0,
  `FechaEdoCuenta` datetime DEFAULT NULL,
  `NumTransferencia` int(11) DEFAULT 0,
  `NroSolicitudChequeTransferencia` int(11) DEFAULT 0,
  `PorPrestamos` int(11) DEFAULT 0,
  `PorRetiros` int(11) DEFAULT 0,
  `Junta` int(11) DEFAULT 0,
  `FechaEdoCuentaCAPRES` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `cuerpobaucher`
--

CREATE TABLE `cuerpobaucher` (
  `Fecha` datetime DEFAULT NULL,
  `NroCheque` varchar(20) DEFAULT NULL,
  `CtaNro` varchar(50) DEFAULT NULL,
  `Banco` varchar(100) DEFAULT NULL,
  `Beneficiario` varchar(100) DEFAULT NULL,
  `CodSocio` varchar(15) DEFAULT NULL,
  `Monto` double DEFAULT 0,
  `Concepto` varchar(200) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `cuotasdemas`
--

CREATE TABLE `cuotasdemas` (
  `CodSocio` int(11) DEFAULT 0,
  `ClavePrestamo` varchar(5) DEFAULT NULL,
  `FechaNomina` datetime DEFAULT NULL,
  `Monto` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `cuotasespeciales`
--

CREATE TABLE `cuotasespeciales` (
  `NroSolicitud` int(11) DEFAULT NULL,
  `CodSocio` int(11) DEFAULT NULL,
  `MontoCuotaEsp` double DEFAULT 0,
  `FechaCuoatEsp` datetime DEFAULT NULL,
  `Pagada` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `descuentose`
--

CREATE TABLE `descuentose` (
  `CodSocio` int(11) DEFAULT 0,
  `ClavePrestamo` varchar(5) DEFAULT NULL,
  `Quincena` int(11) DEFAULT NULL,
  `NroCuotas` int(11) DEFAULT NULL,
  `CuotasPagadas` int(11) DEFAULT NULL,
  `FecDescuento` datetime DEFAULT NULL,
  `Monto` double DEFAULT NULL,
  `TipoMov` varchar(1) DEFAULT NULL,
  `TipoTransaccion` varchar(1) DEFAULT NULL,
  `CONTABILIZADO` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `descuentoso`
--

CREATE TABLE `descuentoso` (
  `CodSocio` int(11) DEFAULT 0,
  `ClavePrestamo` varchar(5) DEFAULT NULL,
  `Semana` int(11) DEFAULT NULL,
  `NroCuotas` int(11) DEFAULT NULL,
  `CuotasPagadas` int(11) DEFAULT NULL,
  `FecDescuento` datetime DEFAULT NULL,
  `Monto` double DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detbancos`
--

CREATE TABLE `detbancos` (
  `CodigoBanco` varchar(3) DEFAULT NULL,
  `FechaDocumento` datetime DEFAULT NULL,
  `TipoMovimiento` varchar(2) DEFAULT NULL,
  `NumeroDocumento` varchar(15) DEFAULT NULL,
  `Monto` double NOT NULL DEFAULT 0,
  `Descripcion` longtext DEFAULT NULL,
  `Conciliado` varchar(1) DEFAULT NULL,
  `Transito` varchar(1) DEFAULT NULL,
  `Asiento` varchar(1) DEFAULT NULL,
  `Numcomprobante` varchar(30) DEFAULT NULL,
  `Anulado` varchar(1) DEFAULT NULL,
  `FechaAnulacion` datetime DEFAULT NULL,
  `Origen` varchar(3) DEFAULT NULL,
  `CODCONBANCO` varchar(12) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detchequetransferencia`
--

CREATE TABLE `detchequetransferencia` (
  `NroSolicitudChequeTransferencia` int(11) NOT NULL DEFAULT 0,
  `NroLinea` int(11) NOT NULL DEFAULT 0,
  `CodContable` varchar(20) DEFAULT NULL,
  `DesCuenta` varchar(100) DEFAULT NULL,
  `TipoOperacion` varchar(1) DEFAULT NULL,
  `Monto` double DEFAULT 0,
  `Anulado` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detcomprobante`
--

CREATE TABLE `detcomprobante` (
  `NumComprobante` varchar(30) NOT NULL,
  `NroLinea` int(11) NOT NULL DEFAULT 0,
  `CodContable` varchar(20) DEFAULT NULL,
  `NumDocumento` varchar(15) DEFAULT NULL,
  `TipoDocumento` varchar(2) DEFAULT NULL,
  `FechaMovimiento` datetime NOT NULL,
  `Descripcion` longtext DEFAULT NULL,
  `Monto` double DEFAULT NULL,
  `DesCuenta` varchar(200) DEFAULT NULL,
  `Oper` varchar(1) DEFAULT NULL,
  `Cerrado` varchar(1) DEFAULT NULL,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detcomprobante2024`
--

CREATE TABLE `detcomprobante2024` (
  `NumComprobante` varchar(30) NOT NULL,
  `NroLinea` int(11) NOT NULL DEFAULT 0,
  `CodContable` varchar(20) DEFAULT NULL,
  `NumDocumento` varchar(15) DEFAULT NULL,
  `TipoDocumento` varchar(2) DEFAULT NULL,
  `FechaMovimiento` datetime NOT NULL,
  `Descripcion` longtext DEFAULT NULL,
  `Monto` double DEFAULT NULL,
  `DesCuenta` varchar(200) DEFAULT NULL,
  `Oper` varchar(1) DEFAULT NULL,
  `Cerrado` varchar(1) DEFAULT NULL,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detcomprobanteoriginal`
--

CREATE TABLE `detcomprobanteoriginal` (
  `NumComprobante` varchar(30) NOT NULL,
  `NroLinea` int(11) NOT NULL DEFAULT 0,
  `CodContable` varchar(20) DEFAULT NULL,
  `NumDocumento` varchar(15) DEFAULT NULL,
  `TipoDocumento` varchar(2) DEFAULT NULL,
  `FechaMovimiento` datetime NOT NULL,
  `Descripcion` longtext DEFAULT NULL,
  `Monto` double DEFAULT NULL,
  `DesCuenta` varchar(200) DEFAULT NULL,
  `Oper` varchar(1) DEFAULT NULL,
  `Cerrado` varchar(1) DEFAULT NULL,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detcomprobante_copia`
--

CREATE TABLE `detcomprobante_copia` (
  `NumComprobante` varchar(30) NOT NULL,
  `NroLinea` int(11) NOT NULL DEFAULT 0,
  `CodContable` varchar(20) DEFAULT NULL,
  `NumDocumento` varchar(15) DEFAULT NULL,
  `TipoDocumento` varchar(2) DEFAULT NULL,
  `FechaMovimiento` datetime NOT NULL,
  `Descripcion` longtext DEFAULT NULL,
  `Monto` double DEFAULT NULL,
  `DesCuenta` varchar(200) DEFAULT NULL,
  `Oper` varchar(1) DEFAULT NULL,
  `Cerrado` varchar(1) DEFAULT NULL,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detdividendos`
--

CREATE TABLE `detdividendos` (
  `Ano` int(11) NOT NULL DEFAULT 0,
  `Mes` int(11) NOT NULL DEFAULT 0,
  `CodSocio` int(11) NOT NULL,
  `SumaAportesS` double DEFAULT 0,
  `SumaAportesP` double DEFAULT 0,
  `Retiros` double DEFAULT 0,
  `Interes` double DEFAULT 0,
  `SaldoMes` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detjunta`
--

CREATE TABLE `detjunta` (
  `NroJunta` double DEFAULT 0,
  `CodSocio` double DEFAULT 0,
  `NombreAosiciado` varchar(200) DEFAULT NULL,
  `MontoBanco` double DEFAULT 0,
  `TipoOperacion` varchar(2) DEFAULT NULL,
  `NroReferencia` varchar(15) DEFAULT NULL,
  `Estatus` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detproveedores`
--

CREATE TABLE `detproveedores` (
  `CodProveedor` varchar(3) DEFAULT NULL,
  `Descripcion` longtext DEFAULT NULL,
  `Monto` double DEFAULT 0,
  `Iva` double DEFAULT 0,
  `MontoTotal` double DEFAULT 0,
  `TipoDocumento` varchar(2) DEFAULT NULL,
  `NumeroDocumento` double DEFAULT 0,
  `FechaDocumento` datetime DEFAULT NULL,
  `Estatus` varchar(1) DEFAULT NULL,
  `FecPago` datetime DEFAULT NULL,
  `CodigoBanco` varchar(3) DEFAULT NULL,
  `NumCheque` varchar(12) DEFAULT NULL,
  `SaldoActualPorPagar` double DEFAULT 0,
  `TipoOperacion` varchar(1) DEFAULT NULL,
  `PartidaContable` varchar(30) DEFAULT NULL,
  `FormaDePago` varchar(2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detreintegros`
--

CREATE TABLE `detreintegros` (
  `NroReintegro` int(11) DEFAULT 0,
  `CodSocio` int(11) DEFAULT NULL,
  `Clave` varchar(5) DEFAULT NULL,
  `DesClave` varchar(50) DEFAULT NULL,
  `MontoReintegro` double DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detsolicitudprestamo`
--

CREATE TABLE `detsolicitudprestamo` (
  `NroSolicitud` int(11) NOT NULL,
  `CODSOCIO` int(11) DEFAULT 0,
  `CODINTERNO` int(11) DEFAULT 0,
  `TOTALHEBERES` double DEFAULT 0,
  `OCHENTAPORCIENTO` double DEFAULT 0,
  `TOTALDEUDA` double DEFAULT 0,
  `TOTALDISPONIBLE` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `detsolicitudretiro`
--

CREATE TABLE `detsolicitudretiro` (
  `NroRetiro` int(11) NOT NULL,
  `CODSOCIO` int(11) DEFAULT 0,
  `CODINTERNO` int(11) DEFAULT 0,
  `TOTALHEBERES` double DEFAULT 0,
  `OCHENTAPORCIENTO` double DEFAULT 0,
  `TOTALDEUDA` double DEFAULT 0,
  `TOTALDISPONIBLE` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `dividendos`
--

CREATE TABLE `dividendos` (
  `AnoD` int(11) NOT NULL DEFAULT 0,
  `MontoRepartido` double DEFAULT 0,
  `Factor` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `edocuentasfianzas`
--

CREATE TABLE `edocuentasfianzas` (
  `FecFianza` datetime DEFAULT NULL,
  `CodSocioAfianzado` int(11) DEFAULT 0,
  `NomSocioAfianzado` varchar(100) DEFAULT NULL,
  `MontoFianza` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `edocuentashaberes`
--

CREATE TABLE `edocuentashaberes` (
  `CodSocio` int(11) NOT NULL,
  `SaldoInicial` double DEFAULT 0,
  `SumAporteS` double DEFAULT NULL,
  `SumAporteP` double DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `edocuentasprestamos`
--

CREATE TABLE `edocuentasprestamos` (
  `CodSocio` int(11) NOT NULL,
  `ClavePrestamo` varchar(5) NOT NULL,
  `DesPrestamo` varchar(50) DEFAULT NULL,
  `FecPrestamo` datetime NOT NULL,
  `FecInicio` datetime DEFAULT NULL,
  `FecFinaliza` datetime DEFAULT NULL,
  `MontoPrestamo` double DEFAULT NULL,
  `Descuento` double DEFAULT NULL,
  `NroCuotas` double DEFAULT NULL,
  `CuotasCanceladas` double DEFAULT NULL,
  `SaldoPrestamo` double DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `edocuentasretiros`
--

CREATE TABLE `edocuentasretiros` (
  `CodSocio` int(11) NOT NULL,
  `FecRetiro` datetime DEFAULT NULL,
  `MontoRetiro` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `encabezadobaucher`
--

CREATE TABLE `encabezadobaucher` (
  `MontoCheque` double DEFAULT 0,
  `Beneficiario` varchar(100) DEFAULT NULL,
  `Fecha` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `errores de conversión`
--

CREATE TABLE `errores de conversión` (
  `Tipo de objeto` varchar(255) DEFAULT NULL,
  `Nombre de objeto` varchar(255) DEFAULT NULL,
  `Descripción del error` longtext DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `errores de conversión1`
--

CREATE TABLE `errores de conversión1` (
  `Tipo de objeto` varchar(255) DEFAULT NULL,
  `Nombre de objeto` varchar(255) DEFAULT NULL,
  `Descripción del error` longtext DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `errores de conversión2`
--

CREATE TABLE `errores de conversión2` (
  `Tipo de objeto` varchar(255) DEFAULT NULL,
  `Nombre de objeto` varchar(255) DEFAULT NULL,
  `Descripción del error` longtext DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `errores de conversión3`
--

CREATE TABLE `errores de conversión3` (
  `Tipo de objeto` varchar(255) DEFAULT NULL,
  `Nombre de objeto` varchar(255) DEFAULT NULL,
  `Descripción del error` longtext DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `errores de conversión4`
--

CREATE TABLE `errores de conversión4` (
  `Tipo de objeto` varchar(255) DEFAULT NULL,
  `Nombre de objeto` varchar(255) DEFAULT NULL,
  `Descripción del error` longtext DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `errores de conversión5`
--

CREATE TABLE `errores de conversión5` (
  `Tipo de objeto` varchar(255) DEFAULT NULL,
  `Nombre de objeto` varchar(255) DEFAULT NULL,
  `Descripción del error` longtext DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `errores de conversión6`
--

CREATE TABLE `errores de conversión6` (
  `Tipo de objeto` varchar(255) DEFAULT NULL,
  `Nombre de objeto` varchar(255) DEFAULT NULL,
  `Descripción del error` longtext DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `errores de conversión7`
--

CREATE TABLE `errores de conversión7` (
  `Tipo de objeto` varchar(255) DEFAULT NULL,
  `Nombre de objeto` varchar(255) DEFAULT NULL,
  `Descripción del error` longtext DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `errores de conversión8`
--

CREATE TABLE `errores de conversión8` (
  `Tipo de objeto` varchar(255) DEFAULT NULL,
  `Nombre de objeto` varchar(255) DEFAULT NULL,
  `Descripción del error` longtext DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `errores de conversión9`
--

CREATE TABLE `errores de conversión9` (
  `Tipo de objeto` varchar(255) DEFAULT NULL,
  `Nombre de objeto` varchar(255) DEFAULT NULL,
  `Descripción del error` longtext DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `errores de conversión10`
--

CREATE TABLE `errores de conversión10` (
  `Tipo de objeto` varchar(255) DEFAULT NULL,
  `Nombre de objeto` varchar(255) DEFAULT NULL,
  `Descripción del error` longtext DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `fianzas`
--

CREATE TABLE `fianzas` (
  `NroFianza` int(11) NOT NULL DEFAULT 0,
  `FecFianza` datetime DEFAULT NULL,
  `CodSocioFiador` int(11) DEFAULT 0,
  `CodSocioDeudor` int(11) DEFAULT 0,
  `MontoFianza` double DEFAULT 0,
  `NroSolicitud` int(11) DEFAULT 0,
  `NombrecompletoFiador` varchar(50) DEFAULT NULL,
  `SaldoFianza` double DEFAULT 0,
  `Junta` double DEFAULT 0,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `haberesasociados`
--

CREATE TABLE `haberesasociados` (
  `CodInterno` varchar(4) DEFAULT NULL,
  `CodSocio` varchar(8) DEFAULT NULL,
  `AHORROSOCIO` double DEFAULT 0,
  `APORTEPATRONAL` double DEFAULT 0,
  `AHORROVOLUNTARIO` double DEFAULT 0,
  `RETIROS` double DEFAULT 0,
  `TOTALNETO` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `hoja1`
--

CREATE TABLE `hoja1` (
  `ID` int(11) NOT NULL,
  `Campo1` varchar(255) DEFAULT NULL,
  `Campo2` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `hoja1con`
--

CREATE TABLE `hoja1con` (
  `Campo1` varchar(255) DEFAULT NULL,
  `Campo2` varchar(255) DEFAULT NULL,
  `CED` double DEFAULT 0,
  `TIPO` varchar(2) DEFAULT NULL,
  `COD` varchar(9) DEFAULT NULL,
  `AUX1` varchar(3) DEFAULT NULL,
  `AUX2` varchar(8) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `intdiferido`
--

CREATE TABLE `intdiferido` (
  `NroSolicitud` int(11) DEFAULT NULL,
  `CalculoAno` int(11) DEFAULT 0,
  `NroCuotas` int(11) DEFAULT NULL,
  `MonIntDiferido` double DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `mesescerrados`
--

CREATE TABLE `mesescerrados` (
  `Ano` int(11) NOT NULL DEFAULT 0,
  `Mes` int(11) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `modificaciones`
--

CREATE TABLE `modificaciones` (
  `CodSocio` double DEFAULT NULL,
  `Campo2` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `motivoretiro`
--

CREATE TABLE `motivoretiro` (
  `CodigoMotivo` varchar(2) NOT NULL,
  `Descripcion` varchar(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `noexisten`
--

CREATE TABLE `noexisten` (
  `Tipo` varchar(50) DEFAULT NULL,
  `Nro` varchar(50) DEFAULT NULL,
  `Monto` double DEFAULT 0,
  `Fecha1` varchar(50) DEFAULT NULL,
  `Fecha2` varchar(50) DEFAULT NULL,
  `Proceso` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `nominarecibida`
--

CREATE TABLE `nominarecibida` (
  `FechaNomina` datetime NOT NULL,
  `PerteneceA` varchar(1) NOT NULL,
  `MesSemana` int(11) NOT NULL DEFAULT 0,
  `Cancelada` varchar(1) DEFAULT NULL,
  `NomBanco` varchar(30) DEFAULT NULL,
  `NumeroDeposito` varchar(15) DEFAULT NULL,
  `NumeroCheque` varchar(15) DEFAULT NULL,
  `MontoCheque` double DEFAULT 0,
  `Monto` double DEFAULT 0,
  `FechaCancelacion` datetime DEFAULT NULL,
  `NombreArchivo` varchar(60) DEFAULT NULL,
  `NumComprobante` double DEFAULT 0,
  `FechaCarga` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `nuevossocios`
--

CREATE TABLE `nuevossocios` (
  `CodSocio` int(11) NOT NULL DEFAULT 0,
  `Impreso` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `pagodividendos`
--

CREATE TABLE `pagodividendos` (
  `CodSocio` int(11) NOT NULL,
  `AnoD` int(11) DEFAULT 0,
  `CodBanco` varchar(2) DEFAULT NULL,
  `NroCheque` int(11) DEFAULT 0,
  `MontoCheque` double DEFAULT 0,
  `Cheque` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `permisologia`
--

CREATE TABLE `permisologia` (
  `Usuario` varchar(20) DEFAULT NULL,
  `Modulo` varchar(15) DEFAULT NULL,
  `Incluir` tinyint(1) DEFAULT NULL,
  `Modificar` tinyint(1) DEFAULT NULL,
  `Eliminar` tinyint(1) DEFAULT NULL,
  `Consultar` tinyint(1) DEFAULT NULL,
  `Reportes` tinyint(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `piebaucher`
--

CREATE TABLE `piebaucher` (
  `CodContable` varchar(20) DEFAULT NULL,
  `Descuenta` varchar(100) DEFAULT NULL,
  `Beneficiario` varchar(50) DEFAULT NULL,
  `Debe` double DEFAULT 0,
  `Haber` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `precierre`
--

CREATE TABLE `precierre` (
  `CODIGO` varchar(50) DEFAULT NULL,
  `NOMBRE` varchar(50) DEFAULT NULL,
  `MONTO` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `prestamos`
--

CREATE TABLE `prestamos` (
  `CodSocio` int(11) NOT NULL,
  `ClavePrestamo` int(11) NOT NULL DEFAULT 0,
  `NroSolicitud` int(11) NOT NULL,
  `FecPrestamo` datetime NOT NULL,
  `FecInicio` datetime DEFAULT NULL,
  `FecFinaliza` datetime DEFAULT NULL,
  `MontoPrestamo` double DEFAULT NULL,
  `Descuento` double DEFAULT NULL,
  `NroCuotas` double DEFAULT NULL,
  `CuotasCanceladas` double DEFAULT 0,
  `PorInteres` double DEFAULT 0,
  `SaldoPrestamo` double DEFAULT 0,
  `IntCausado` double DEFAULT 0,
  `IntCausadoAP` double DEFAULT 0,
  `ComisionGda` double DEFAULT 0,
  `Refinanciado` varchar(1) DEFAULT 'N',
  `NroSolicitudRefinancia` int(11) DEFAULT 0,
  `IntDevuelto` double DEFAULT 0,
  `Cancelado` varchar(1) DEFAULT 'N',
  `FecCancelacion` datetime DEFAULT NULL,
  `FecUltimoCierre` datetime DEFAULT NULL,
  `CanceladoRetiro` varchar(1) DEFAULT 'N',
  `NroRetiro` double DEFAULT 0,
  `Informatica` varchar(1) DEFAULT 'S',
  `CodInterno` double DEFAULT 0,
  `CuotasEspeciales` int(11) DEFAULT 0,
  `Anulado` varchar(1) DEFAULT 'N',
  `FecAnulacion` datetime DEFAULT NULL,
  `Junta` double DEFAULT 0,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `prestamosacancelar`
--

CREATE TABLE `prestamosacancelar` (
  `ClavePrestamo` varchar(5) DEFAULT NULL,
  `Descripcion` varchar(40) DEFAULT NULL,
  `Saldo` double DEFAULT 0,
  `Cancelar` tinyint(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `reintegros`
--

CREATE TABLE `reintegros` (
  `NroReintegro` int(11) NOT NULL DEFAULT 0,
  `CodSocio` int(11) DEFAULT NULL,
  `ClavePrestamo` varchar(5) DEFAULT NULL,
  `FecReintegro` datetime DEFAULT NULL,
  `MontoReintegro` double DEFAULT NULL,
  `CodMotivoReintegro` varchar(2) DEFAULT NULL,
  `Cancelado` varchar(1) DEFAULT NULL,
  `CodBanco` int(11) DEFAULT 0,
  `NroCheque` int(11) DEFAULT 0,
  `MontoCheque` double DEFAULT 0,
  `Asiento` varchar(1) DEFAULT NULL,
  `FechaCheque` datetime DEFAULT NULL,
  `Anulado` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `relacionbanco`
--

CREATE TABLE `relacionbanco` (
  `CodSocio` double DEFAULT 0,
  `NombreCompleto` varchar(60) DEFAULT NULL,
  `CodBanco` varchar(3) DEFAULT NULL,
  `NroCheque` varchar(30) DEFAULT NULL,
  `MontoCheque` double DEFAULT 0,
  `FechaCheque` datetime DEFAULT NULL,
  `NombreBanco` varchar(50) DEFAULT NULL,
  `NroCtaBanco` varchar(30) DEFAULT NULL,
  `NroJunta` int(11) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `relacioncarta`
--

CREATE TABLE `relacioncarta` (
  `CartaInstruccion` int(11) DEFAULT 0,
  `Fecha` datetime DEFAULT NULL,
  `CodSocio` int(11) DEFAULT NULL,
  `NombreCompleto` varchar(60) DEFAULT NULL,
  `NroCtaBanco` varchar(30) DEFAULT NULL,
  `MontoCheque` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `relacionrechumanos`
--

CREATE TABLE `relacionrechumanos` (
  `CodSocio` int(11) DEFAULT NULL,
  `NombreCompleto` varchar(60) DEFAULT NULL,
  `ClavePrestamo` varchar(5) DEFAULT NULL,
  `DesPrestamo` varchar(50) DEFAULT NULL,
  `CodInterno` int(11) DEFAULT 0,
  `TipoMovimiento` varchar(1) DEFAULT NULL,
  `MontoPrestamo` double DEFAULT NULL,
  `Descuento` double DEFAULT NULL,
  `NroCuotas` double DEFAULT NULL,
  `FecVariacion` datetime DEFAULT NULL,
  `Enviado` varchar(1) DEFAULT NULL,
  `Cargo` varchar(3) DEFAULT NULL,
  `Frecuencia` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `renovaciones`
--

CREATE TABLE `renovaciones` (
  `Num_Ref_Renovacion` double DEFAULT NULL,
  `FchaNvaColo` datetime DEFAULT NULL,
  `FechaHasta` datetime DEFAULT NULL,
  `CodigoBanco` double DEFAULT NULL,
  `MontoColocacion` double DEFAULT NULL,
  `RefOriginal` varchar(255) DEFAULT NULL,
  `FactorCapitalizacion` double DEFAULT NULL,
  `Plazo` double DEFAULT NULL,
  `Tasa` double DEFAULT NULL,
  `Renovada` varchar(255) DEFAULT NULL,
  `CodTipoInstrumento` varchar(255) DEFAULT NULL,
  `Estatus` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `resultadodenomina`
--

CREATE TABLE `resultadodenomina` (
  `MediaPzo` double DEFAULT 0,
  `CortoPzo` double DEFAULT 0,
  `Especial` double DEFAULT 0,
  `Aportes` double DEFAULT 0,
  `NominaEsp` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `resumenporsocio`
--

CREATE TABLE `resumenporsocio` (
  `CodSocio` int(11) NOT NULL,
  `NombreCompleto` varchar(60) DEFAULT NULL,
  `MP` double DEFAULT 0,
  `CP` double DEFAULT 0,
  `ES` double DEFAULT 0,
  `RT` double DEFAULT 0,
  `HBS` double DEFAULT 0,
  `HBP` double DEFAULT 0,
  `SI` double DEFAULT 0,
  `SA` double DEFAULT 0,
  `CO` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `retiros`
--

CREATE TABLE `retiros` (
  `NroRetiro` int(11) NOT NULL DEFAULT 0,
  `CodSocio` int(11) DEFAULT NULL,
  `CodInterno` varchar(8) DEFAULT NULL,
  `FecRetiro` datetime DEFAULT NULL,
  `MontoRetiro` double DEFAULT NULL,
  `CodigoTipoRetiro` varchar(2) DEFAULT NULL,
  `CodigoMotivo` varchar(2) DEFAULT NULL,
  `Cancelado` varchar(1) DEFAULT NULL,
  `CodBanco` int(11) DEFAULT 0,
  `NroCheque` varchar(12) DEFAULT NULL,
  `MontoCheque` double DEFAULT 0,
  `Asiento` varchar(1) DEFAULT NULL,
  `FechaCheque` datetime DEFAULT NULL,
  `Anulado` varchar(1) DEFAULT NULL,
  `FecAnulacion` datetime DEFAULT NULL,
  `MontoRetiroAS` double DEFAULT 0,
  `MontoRetiroAP` double DEFAULT 0,
  `MontoRetiroAV` double DEFAULT 0,
  `InteresDevuelto` double DEFAULT 0,
  `ClavePrestamo` int(11) DEFAULT 0,
  `ReintegroCuotasDemas` double DEFAULT 0,
  `MontoPrestamosACancelar` double DEFAULT 0,
  `FormaDePago` varchar(2) DEFAULT NULL,
  `GastosAdm` double DEFAULT 0,
  `Junta` double DEFAULT 0,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL,
  `CODCONBANCO` varchar(12) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `socios`
--

CREATE TABLE `socios` (
  `CodSocio` int(11) NOT NULL DEFAULT 0,
  `NombreCompleto` varchar(60) DEFAULT NULL,
  `Estatus` varchar(1) DEFAULT NULL,
  `NroCtaBanco` varchar(20) DEFAULT NULL,
  `Frecuencia` varchar(1) DEFAULT NULL,
  `CodigoTN` int(11) DEFAULT 0,
  `FechaIngreso` datetime DEFAULT NULL,
  `PorAporteS` double DEFAULT 0,
  `PorAporteP` double DEFAULT 0,
  `SaldoInicial` double DEFAULT 0,
  `SaldoActual` double DEFAULT 0,
  `FecUltimoPrestamo` datetime DEFAULT NULL,
  `Estado` int(11) DEFAULT 0,
  `Organismo` int(11) DEFAULT 0,
  `Telefonos` varchar(50) DEFAULT NULL,
  `CodInterno` double DEFAULT 0,
  `FechaUltRecPago` datetime DEFAULT NULL,
  `MtoUltRecPago` double DEFAULT 0,
  `FechaEgreso` datetime DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL,
  `UltimaModificacion` datetime DEFAULT NULL,
  `Email` varchar(50) DEFAULT NULL,
  `CodCargo` int(11) DEFAULT 0,
  `Usuario` varchar(4) DEFAULT NULL,
  `Pcname` varchar(20) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `solicitud`
--

CREATE TABLE `solicitud` (
  `NroSolicitud` int(11) NOT NULL,
  `FecSolicitud` datetime DEFAULT NULL,
  `CodSocio` int(11) DEFAULT 0,
  `CodInterno` double DEFAULT 0,
  `ClavePrestamo` int(11) DEFAULT 0,
  `Monto` double DEFAULT NULL,
  `FecInicio` datetime DEFAULT NULL,
  `FecFinaliza` datetime DEFAULT NULL,
  `NroCuotas` int(11) DEFAULT NULL,
  `MontoCuotas` double DEFAULT NULL,
  `CuotasEspeciales` int(11) DEFAULT 0,
  `TotalCuotas` int(11) DEFAULT 0,
  `IntCobAnticipado` double DEFAULT NULL,
  `IntCobAP` double DEFAULT NULL,
  `ComisionGda` double DEFAULT 0,
  `PorInteres` double DEFAULT 0,
  `CodBanco` int(11) DEFAULT 0,
  `NroCheque` varchar(12) DEFAULT NULL,
  `MontoCheque` double DEFAULT 0,
  `FechaCheque` datetime DEFAULT NULL,
  `MonRefinanciadoMedCor` double DEFAULT 0,
  `MonRefinanciadoEqu` double DEFAULT 0,
  `IntDevMedCor` double DEFAULT 0,
  `IntDevEqu` double DEFAULT 0,
  `Asiento` varchar(1) DEFAULT NULL,
  `Aprobado` varchar(1) DEFAULT NULL,
  `Anulado` varchar(1) DEFAULT NULL,
  `NombreCompleto` varchar(60) DEFAULT NULL,
  `Descripcion` varchar(40) DEFAULT NULL,
  `FormaDePago` varchar(2) DEFAULT NULL,
  `Junta` double DEFAULT 0,
  `Pcname` varchar(20) DEFAULT NULL,
  `Usuario` varchar(4) DEFAULT NULL,
  `FechaRegistro` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `solicitudeh`
--

CREATE TABLE `solicitudeh` (
  `NroSolicitud` int(11) DEFAULT NULL,
  `PorSolicitud` double DEFAULT 0,
  `TipoCredito` varchar(1) DEFAULT NULL,
  `MontoSolicitado` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tabla1`
--

CREATE TABLE `tabla1` (
  `Registro` int(11) NOT NULL,
  `NroRetiro` int(11) DEFAULT 0,
  `CodSocio` int(11) DEFAULT NULL,
  `Frecuencia` varchar(1) DEFAULT NULL,
  `MedianoPzo` double DEFAULT 0,
  `IDMedianoPzo` double DEFAULT 0,
  `CortoPzo` double DEFAULT 0,
  `IDCortoPzo` double DEFAULT 0,
  `EquiHogar` double DEFAULT 0,
  `IDEquiHogar` double DEFAULT 0,
  `Especial` double DEFAULT 0,
  `IDEspecial` double DEFAULT 0,
  `Especial1` double DEFAULT 0,
  `IDEspecial1` double DEFAULT 0,
  `Baul` double DEFAULT 0,
  `Funerario` double DEFAULT 0,
  `Cesta` double DEFAULT 0,
  `Plan` double DEFAULT 0,
  `CodBanco` varchar(2) DEFAULT NULL,
  `NroCheque` int(11) DEFAULT 0,
  `MontoRetiro` double DEFAULT NULL,
  `MontoCheque` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tabla2`
--

CREATE TABLE `tabla2` (
  `NumComprobante` varchar(30) DEFAULT NULL,
  `Debe` double DEFAULT 0,
  `Haber` double DEFAULT 0,
  `Diferencia` double DEFAULT 0,
  `FecComprobante` datetime DEFAULT NULL,
  `FecRegistro` datetime DEFAULT NULL,
  `Descripcion` varchar(200) DEFAULT NULL,
  `NroCompSCA` varchar(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tabla3`
--

CREATE TABLE `tabla3` (
  `CodSocio` int(11) DEFAULT 0,
  `TipoPrestamo` varchar(5) DEFAULT NULL,
  `Sumatoria` double DEFAULT 0,
  `Fecha` datetime DEFAULT NULL,
  `NroCuotas` int(11) DEFAULT 0,
  `Moncuotas` double DEFAULT 0,
  `CuotasPagadas` int(11) DEFAULT 0,
  `SaldoPrestamo` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tablafondocomun`
--

CREATE TABLE `tablafondocomun` (
  `Tipo` varchar(50) DEFAULT NULL,
  `Nro` varchar(50) DEFAULT NULL,
  `Monto` varchar(50) DEFAULT NULL,
  `Fecha1` varchar(50) DEFAULT NULL,
  `Fecha2` varchar(50) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tablasanteriores2016`
--

CREATE TABLE `tablasanteriores2016` (
  `CUOTA` double DEFAULT NULL,
  `CUOTACAPITAL` double DEFAULT NULL,
  `CAPITALACUMULADO` double DEFAULT NULL,
  `CUOTAINTERES` double DEFAULT NULL,
  `ACUMULADOINT` double DEFAULT NULL,
  `SALDOPRESTAMO` double DEFAULT NULL,
  `FECHA` datetime DEFAULT NULL,
  `TIPOP` double DEFAULT NULL,
  `CODINT` double DEFAULT NULL,
  `SOLICITUD` varchar(255) DEFAULT NULL,
  `CODSOCIO` double DEFAULT 0,
  `CONTAB` varchar(1) DEFAULT NULL,
  `ANULADO` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tabla_suma_debe_para_bal_com`
--

CREATE TABLE `tabla_suma_debe_para_bal_com` (
  `CODCONTABLE` varchar(20) DEFAULT NULL,
  `SUMA_DE_DEBE` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tabla_suma_debe_para_calcular_saldo_ant_para_bal_com`
--

CREATE TABLE `tabla_suma_debe_para_calcular_saldo_ant_para_bal_com` (
  `CODCONTABLE` varchar(20) DEFAULT NULL,
  `SUMA_DE_DEBE` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tabla_suma_haber_para_bal_com`
--

CREATE TABLE `tabla_suma_haber_para_bal_com` (
  `CODCONTABLE` varchar(20) DEFAULT NULL,
  `SUMA_DE_HABER` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tabmovbancos`
--

CREATE TABLE `tabmovbancos` (
  `FechaDocumento` datetime DEFAULT NULL,
  `TipoMovimiento` varchar(2) DEFAULT NULL,
  `NumeroDocumento` varchar(15) DEFAULT NULL,
  `Monto` double NOT NULL DEFAULT 0,
  `Descripcion` varchar(35) DEFAULT NULL,
  `Debe` double DEFAULT 0,
  `Haber` double DEFAULT 0,
  `Saldo` double DEFAULT 0,
  `SaldoAnt` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tabprestamoespeciales`
--

CREATE TABLE `tabprestamoespeciales` (
  `NroSolicitud` int(11) DEFAULT NULL,
  `FecSolicitud` datetime DEFAULT NULL,
  `CodSocio` int(11) DEFAULT NULL,
  `ClavePrestamo` varchar(255) DEFAULT NULL,
  `Monto` double DEFAULT NULL,
  `FecInicio` datetime DEFAULT NULL,
  `FecFinaliza` datetime DEFAULT NULL,
  `NroCuotas` int(11) DEFAULT NULL,
  `MontoCuotas` double DEFAULT NULL,
  `CuotasEspeciales` int(11) DEFAULT 0,
  `TotalCuotas` int(11) DEFAULT 0,
  `MontoCuotaEsp1` double DEFAULT 0,
  `MontoCuotaEsp2` double DEFAULT 0,
  `FechacuotaEsp1` datetime DEFAULT NULL,
  `FechacuotaEsp2` datetime DEFAULT NULL,
  `NombreCompleto` varchar(60) DEFAULT NULL,
  `MontoCheque` double DEFAULT 0,
  `IntCobAnticipado` double DEFAULT NULL,
  `IntDevMedCor` double DEFAULT 0,
  `MonRefinanciadoMedCor` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tab_cuentas_creadas_de_enero_a_junio`
--

CREATE TABLE `tab_cuentas_creadas_de_enero_a_junio` (
  `CUENTA` varchar(255) DEFAULT NULL,
  `NOMBRE` varchar(200) DEFAULT NULL,
  `CODCONTABLESISCAJA` varchar(8) DEFAULT NULL,
  `CODCONTABLEAUXSISCAJA` varchar(8) DEFAULT NULL,
  `CODCOMPLETO` varchar(16) DEFAULT NULL,
  `TIPO` varchar(2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tab_cuentas_delbia_a_anexar_en_catcuentas`
--

CREATE TABLE `tab_cuentas_delbia_a_anexar_en_catcuentas` (
  `Codigo` varchar(16) DEFAULT NULL,
  `DesCuenta` varchar(255) DEFAULT NULL,
  `CodContable` varchar(8) DEFAULT NULL,
  `CodContableAUX` varchar(8) DEFAULT NULL,
  `TIPO` varchar(2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tempdetcomprobante`
--

CREATE TABLE `tempdetcomprobante` (
  `NumComprobante` varchar(30) NOT NULL,
  `NroLinea` int(11) NOT NULL DEFAULT 0,
  `CodContable` varchar(20) DEFAULT NULL,
  `NumDocumento` varchar(15) DEFAULT NULL,
  `TipoDocumento` varchar(2) DEFAULT NULL,
  `FechaMovimiento` datetime NOT NULL,
  `Descripcion` longtext DEFAULT NULL,
  `Monto` double DEFAULT NULL,
  `Oper` varchar(50) DEFAULT NULL,
  `Cerrado` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tempdetcomprobante2015`
--

CREATE TABLE `tempdetcomprobante2015` (
  `NumComprobante` varchar(30) NOT NULL,
  `NroLinea` int(11) NOT NULL DEFAULT 0,
  `CodContable` varchar(16) DEFAULT NULL,
  `NumDocumento` varchar(15) DEFAULT NULL,
  `TipoDocumento` varchar(2) DEFAULT 'DP',
  `FechaMovimiento` datetime NOT NULL,
  `Descripcion` longtext DEFAULT NULL,
  `Monto` double DEFAULT NULL,
  `Oper` varchar(50) DEFAULT NULL,
  `Cerrado` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tempdetcomprobante20151`
--

CREATE TABLE `tempdetcomprobante20151` (
  `NumComprobante` varchar(30) NOT NULL,
  `NroLinea` int(11) NOT NULL DEFAULT 0,
  `CodContable` varchar(16) DEFAULT NULL,
  `NumDocumento` varchar(15) DEFAULT NULL,
  `TipoDocumento` varchar(2) DEFAULT 'DP',
  `FechaMovimiento` datetime NOT NULL,
  `Descripcion` longtext DEFAULT NULL,
  `Monto` double DEFAULT NULL,
  `Oper` varchar(50) DEFAULT NULL,
  `Cerrado` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `templeerprestamos`
--

CREATE TABLE `templeerprestamos` (
  `CodSocio` int(11) DEFAULT 0,
  `CP` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tempprestamos`
--

CREATE TABLE `tempprestamos` (
  `CodSocio` int(11) DEFAULT NULL,
  `ClavePrestamo` varchar(3) DEFAULT NULL,
  `NroSolicitud` int(11) NOT NULL,
  `FecPrestamo` datetime NOT NULL,
  `Descripcion` varchar(40) DEFAULT NULL,
  `FecInicio` datetime DEFAULT NULL,
  `FecFinaliza` datetime DEFAULT NULL,
  `MontoPrestamo` double DEFAULT NULL,
  `Descuento` double DEFAULT NULL,
  `NroCuotas` double DEFAULT NULL,
  `CuotasCanceladas` double DEFAULT NULL,
  `SaldoPrestamo` double DEFAULT NULL,
  `CuotasPendientes` double DEFAULT 0,
  `TiempoenMesesParaPrimerPrestamo` int(11) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tempsociosparadividendos`
--

CREATE TABLE `tempsociosparadividendos` (
  `CodSocio` int(11) DEFAULT NULL,
  `Ano` int(11) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tipoinstrumento`
--

CREATE TABLE `tipoinstrumento` (
  `CodTipoInstrumento` varchar(3) NOT NULL,
  `Descripcion` varchar(20) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tiponomina`
--

CREATE TABLE `tiponomina` (
  `CodigoTN` int(11) NOT NULL DEFAULT 0,
  `Descripcion` varchar(40) DEFAULT NULL,
  `Frecuencia` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tipoprestamo`
--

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
  `InteresAnual` double DEFAULT NULL,
  `AfectaDisponibilidad` varchar(1) DEFAULT NULL,
  `ModoCalculo` varchar(1) DEFAULT NULL,
  `InteresAnticipado` varchar(1) DEFAULT NULL,
  `ReintegraInteres` varchar(1) DEFAULT NULL,
  `SumaCapInt` varchar(1) DEFAULT NULL,
  `Fiador` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tiporetiro`
--

CREATE TABLE `tiporetiro` (
  `CodigoTipoRetiro` varchar(2) NOT NULL,
  `Descripcion` varchar(25) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tipo_de_prestamos_cp_para_act_tab_tipo_prestamos`
--

CREATE TABLE `tipo_de_prestamos_cp_para_act_tab_tipo_prestamos` (
  `CodContable` varchar(255) DEFAULT NULL,
  `DesCuenta` varchar(255) DEFAULT NULL,
  `CLAVENOM` varchar(3) DEFAULT NULL,
  `CLAVE` int(11) DEFAULT 0,
  `CTAING` varchar(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tipo_prestamos_actualizados`
--

CREATE TABLE `tipo_prestamos_actualizados` (
  `COD` double DEFAULT NULL,
  `DESC` varchar(255) DEFAULT NULL,
  `Campo3` double DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `totalesedocuentas`
--

CREATE TABLE `totalesedocuentas` (
  `CodSocio` int(11) NOT NULL,
  `SaldoInicial` double DEFAULT 0,
  `SumAporteS` double DEFAULT 0,
  `SumAporteP` double DEFAULT 0,
  `Total_Haberes_Menos_Retiros` double DEFAULT 0,
  `Total_20_Porciento` double DEFAULT 0,
  `Total_80_Porciento` double DEFAULT 0,
  `Total_Compromisos` double DEFAULT 0,
  `Total_Disponible` double DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `usuarios`
--

CREATE TABLE `usuarios` (
  `Codigo` int(11) NOT NULL,
  `Usuario` varchar(20) DEFAULT NULL,
  `NombreUsuario` varchar(70) DEFAULT NULL,
  `Contrasena` varchar(20) DEFAULT NULL,
  `Administrador` varchar(1) DEFAULT NULL,
  `Permisos` varchar(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `variacionesnomina`
--

CREATE TABLE `variacionesnomina` (
  `CodSocio` double NOT NULL DEFAULT 0,
  `Porcentaje` int(11) DEFAULT 0,
  `Accion` varchar(1) NOT NULL,
  `Mes` int(11) DEFAULT 0,
  `Ano` int(11) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `variaciones_no_en_siscaja`
--

CREATE TABLE `variaciones_no_en_siscaja` (
  `Campo1` double DEFAULT NULL,
  `Campo2` double DEFAULT NULL,
  `Campo3` double DEFAULT NULL,
  `Campo4` varchar(255) DEFAULT NULL,
  `Campo5` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci;

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `alertas`
--
ALTER TABLE `alertas`
  ADD PRIMARY KEY (`IdRegistro`),
  ADD KEY `CodSocio` (`CodSocio`),
  ADD KEY `IdRegistro` (`IdRegistro`);

--
-- Indices de la tabla `amortizacion`
--
ALTER TABLE `amortizacion`
  ADD PRIMARY KEY (`NroSolicitud`,`Fecha`,`NroCuotas`),
  ADD KEY `ClavePrestamo` (`ClavePrestamo`);

--
-- Indices de la tabla `amortizacioninteres`
--
ALTER TABLE `amortizacioninteres`
  ADD PRIMARY KEY (`NumComprobante`,`NroLinea`,`FechaMovimiento`);

--
-- Indices de la tabla `anocerrados`
--
ALTER TABLE `anocerrados`
  ADD PRIMARY KEY (`Id`);

--
-- Indices de la tabla `auditoria`
--
ALTER TABLE `auditoria`
  ADD PRIMARY KEY (`Nro`);

--
-- Indices de la tabla `balancec`
--
ALTER TABLE `balancec`
  ADD UNIQUE KEY `CodContable` (`CodContable`);

--
-- Indices de la tabla `balanceg`
--
ALTER TABLE `balanceg`
  ADD PRIMARY KEY (`CODIGO`,`CodPrimerAux`,`CodContableAux`);

--
-- Indices de la tabla `cancelaciones`
--
ALTER TABLE `cancelaciones`
  ADD PRIMARY KEY (`CodBanco`,`NroDeposito`,`FecDeposito`);

--
-- Indices de la tabla `capitalizacion`
--
ALTER TABLE `capitalizacion`
  ADD PRIMARY KEY (`CodSocio`);

--
-- Indices de la tabla `catbancos`
--
ALTER TABLE `catbancos`
  ADD PRIMARY KEY (`CodigoBanco`,`CodContable`),
  ADD KEY `CodigoBanco` (`CodigoBanco`);

--
-- Indices de la tabla `catcapitanias`
--
ALTER TABLE `catcapitanias`
  ADD PRIMARY KEY (`CodCapitania`);

--
-- Indices de la tabla `catcargos`
--
ALTER TABLE `catcargos`
  ADD PRIMARY KEY (`CodCargo`);

--
-- Indices de la tabla `catcomprobantes`
--
ALTER TABLE `catcomprobantes`
  ADD PRIMARY KEY (`NumComprobante`,`FechaComprobante`,`AnoProceso`);

--
-- Indices de la tabla `catcomprobantes_2024`
--
ALTER TABLE `catcomprobantes_2024`
  ADD PRIMARY KEY (`NumComprobante`,`FechaComprobante`,`AnoProceso`);

--
-- Indices de la tabla `catcuentas`
--
ALTER TABLE `catcuentas`
  ADD PRIMARY KEY (`CodContable`,`CodPrimerAux`,`CodContableAux`);

--
-- Indices de la tabla `catcuentas1`
--
ALTER TABLE `catcuentas1`
  ADD PRIMARY KEY (`CodContable`,`CodPrimerAux`,`CodContableAux`);

--
-- Indices de la tabla `catcuentas_enruque`
--
ALTER TABLE `catcuentas_enruque`
  ADD PRIMARY KEY (`CodContable`,`CodPrimerAux`,`CodContableAux`);

--
-- Indices de la tabla `catemisionchetrans`
--
ALTER TABLE `catemisionchetrans`
  ADD PRIMARY KEY (`NroSolicitudChequeTransferencia`);

--
-- Indices de la tabla `catestados`
--
ALTER TABLE `catestados`
  ADD PRIMARY KEY (`CodEstado`);

--
-- Indices de la tabla `catjuntas`
--
ALTER TABLE `catjuntas`
  ADD PRIMARY KEY (`NroJunta`);

--
-- Indices de la tabla `catproveedores`
--
ALTER TABLE `catproveedores`
  ADD PRIMARY KEY (`CodProveedor`);

--
-- Indices de la tabla `consolidado`
--
ALTER TABLE `consolidado`
  ADD PRIMARY KEY (`CodSocio`);

--
-- Indices de la tabla `descuentose`
--
ALTER TABLE `descuentose`
  ADD KEY `ClavePrestamo` (`ClavePrestamo`);

--
-- Indices de la tabla `detchequetransferencia`
--
ALTER TABLE `detchequetransferencia`
  ADD PRIMARY KEY (`NroSolicitudChequeTransferencia`,`NroLinea`);

--
-- Indices de la tabla `detcomprobante`
--
ALTER TABLE `detcomprobante`
  ADD PRIMARY KEY (`NumComprobante`,`NroLinea`,`FechaMovimiento`);

--
-- Indices de la tabla `detcomprobante2024`
--
ALTER TABLE `detcomprobante2024`
  ADD PRIMARY KEY (`NumComprobante`,`NroLinea`,`FechaMovimiento`);

--
-- Indices de la tabla `detcomprobanteoriginal`
--
ALTER TABLE `detcomprobanteoriginal`
  ADD PRIMARY KEY (`NumComprobante`,`NroLinea`,`FechaMovimiento`);

--
-- Indices de la tabla `detcomprobante_copia`
--
ALTER TABLE `detcomprobante_copia`
  ADD PRIMARY KEY (`NumComprobante`,`NroLinea`,`FechaMovimiento`);

--
-- Indices de la tabla `detdividendos`
--
ALTER TABLE `detdividendos`
  ADD PRIMARY KEY (`Ano`,`Mes`,`CodSocio`);

--
-- Indices de la tabla `detsolicitudprestamo`
--
ALTER TABLE `detsolicitudprestamo`
  ADD PRIMARY KEY (`NroSolicitud`),
  ADD UNIQUE KEY `NroSolicitud` (`NroSolicitud`);

--
-- Indices de la tabla `detsolicitudretiro`
--
ALTER TABLE `detsolicitudretiro`
  ADD PRIMARY KEY (`NroRetiro`),
  ADD UNIQUE KEY `NroRetiro` (`NroRetiro`);

--
-- Indices de la tabla `dividendos`
--
ALTER TABLE `dividendos`
  ADD PRIMARY KEY (`AnoD`);

--
-- Indices de la tabla `edocuentashaberes`
--
ALTER TABLE `edocuentashaberes`
  ADD PRIMARY KEY (`CodSocio`);

--
-- Indices de la tabla `edocuentasprestamos`
--
ALTER TABLE `edocuentasprestamos`
  ADD PRIMARY KEY (`CodSocio`,`ClavePrestamo`,`FecPrestamo`);

--
-- Indices de la tabla `edocuentasretiros`
--
ALTER TABLE `edocuentasretiros`
  ADD PRIMARY KEY (`CodSocio`);

--
-- Indices de la tabla `fianzas`
--
ALTER TABLE `fianzas`
  ADD PRIMARY KEY (`NroFianza`);

--
-- Indices de la tabla `hoja1`
--
ALTER TABLE `hoja1`
  ADD PRIMARY KEY (`ID`);

--
-- Indices de la tabla `mesescerrados`
--
ALTER TABLE `mesescerrados`
  ADD PRIMARY KEY (`Ano`,`Mes`);

--
-- Indices de la tabla `motivoretiro`
--
ALTER TABLE `motivoretiro`
  ADD PRIMARY KEY (`CodigoMotivo`);

--
-- Indices de la tabla `nominarecibida`
--
ALTER TABLE `nominarecibida`
  ADD PRIMARY KEY (`FechaNomina`,`PerteneceA`,`MesSemana`);

--
-- Indices de la tabla `nuevossocios`
--
ALTER TABLE `nuevossocios`
  ADD PRIMARY KEY (`CodSocio`);

--
-- Indices de la tabla `pagodividendos`
--
ALTER TABLE `pagodividendos`
  ADD PRIMARY KEY (`CodSocio`);

--
-- Indices de la tabla `prestamos`
--
ALTER TABLE `prestamos`
  ADD PRIMARY KEY (`CodSocio`,`ClavePrestamo`,`NroSolicitud`,`FecPrestamo`),
  ADD KEY `ClavePrestamo` (`ClavePrestamo`);

--
-- Indices de la tabla `prestamosacancelar`
--
ALTER TABLE `prestamosacancelar`
  ADD KEY `ClavePrestamo` (`ClavePrestamo`);

--
-- Indices de la tabla `reintegros`
--
ALTER TABLE `reintegros`
  ADD PRIMARY KEY (`NroReintegro`);

--
-- Indices de la tabla `resumenporsocio`
--
ALTER TABLE `resumenporsocio`
  ADD PRIMARY KEY (`CodSocio`),
  ADD UNIQUE KEY `CodSocio` (`CodSocio`);

--
-- Indices de la tabla `retiros`
--
ALTER TABLE `retiros`
  ADD PRIMARY KEY (`NroRetiro`),
  ADD KEY `ClavePrestamo` (`ClavePrestamo`);

--
-- Indices de la tabla `socios`
--
ALTER TABLE `socios`
  ADD PRIMARY KEY (`CodSocio`);

--
-- Indices de la tabla `solicitud`
--
ALTER TABLE `solicitud`
  ADD PRIMARY KEY (`NroSolicitud`),
  ADD KEY `ClavePrestamo` (`ClavePrestamo`);

--
-- Indices de la tabla `tabla1`
--
ALTER TABLE `tabla1`
  ADD PRIMARY KEY (`Registro`);

--
-- Indices de la tabla `tempdetcomprobante`
--
ALTER TABLE `tempdetcomprobante`
  ADD PRIMARY KEY (`NumComprobante`,`NroLinea`,`FechaMovimiento`);

--
-- Indices de la tabla `tempdetcomprobante2015`
--
ALTER TABLE `tempdetcomprobante2015`
  ADD PRIMARY KEY (`NumComprobante`,`NroLinea`,`FechaMovimiento`);

--
-- Indices de la tabla `tempdetcomprobante20151`
--
ALTER TABLE `tempdetcomprobante20151`
  ADD PRIMARY KEY (`NumComprobante`,`NroLinea`,`FechaMovimiento`);

--
-- Indices de la tabla `tempprestamos`
--
ALTER TABLE `tempprestamos`
  ADD PRIMARY KEY (`NroSolicitud`,`FecPrestamo`),
  ADD KEY `ClavePrestamo` (`ClavePrestamo`),
  ADD KEY `FecPrestamo` (`FecPrestamo`);

--
-- Indices de la tabla `tipoinstrumento`
--
ALTER TABLE `tipoinstrumento`
  ADD PRIMARY KEY (`CodTipoInstrumento`);

--
-- Indices de la tabla `tiponomina`
--
ALTER TABLE `tiponomina`
  ADD PRIMARY KEY (`CodigoTN`);

--
-- Indices de la tabla `tipoprestamo`
--
ALTER TABLE `tipoprestamo`
  ADD PRIMARY KEY (`ClavePrestamo`),
  ADD KEY `ClavePrestamo` (`ClavePrestamo`),
  ADD KEY `ClaveNomina` (`ClaveNomina`);

--
-- Indices de la tabla `tiporetiro`
--
ALTER TABLE `tiporetiro`
  ADD PRIMARY KEY (`CodigoTipoRetiro`);

--
-- Indices de la tabla `tipo_de_prestamos_cp_para_act_tab_tipo_prestamos`
--
ALTER TABLE `tipo_de_prestamos_cp_para_act_tab_tipo_prestamos`
  ADD KEY `CLAVE` (`CLAVE`);

--
-- Indices de la tabla `totalesedocuentas`
--
ALTER TABLE `totalesedocuentas`
  ADD PRIMARY KEY (`CodSocio`);

--
-- Indices de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  ADD PRIMARY KEY (`Codigo`);

--
-- Indices de la tabla `variacionesnomina`
--
ALTER TABLE `variacionesnomina`
  ADD PRIMARY KEY (`CodSocio`,`Accion`),
  ADD UNIQUE KEY `CodSocio` (`CodSocio`),
  ADD KEY `Accion` (`Accion`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `alertas`
--
ALTER TABLE `alertas`
  MODIFY `IdRegistro` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `anocerrados`
--
ALTER TABLE `anocerrados`
  MODIFY `Id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `auditoria`
--
ALTER TABLE `auditoria`
  MODIFY `Nro` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `hoja1`
--
ALTER TABLE `hoja1`
  MODIFY `ID` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `tabla1`
--
ALTER TABLE `tabla1`
  MODIFY `Registro` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `usuarios`
--
ALTER TABLE `usuarios`
  MODIFY `Codigo` int(11) NOT NULL AUTO_INCREMENT;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
