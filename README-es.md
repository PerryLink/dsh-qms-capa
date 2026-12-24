# dsh-qms-capa

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) | [English](README-en.md) | Español

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node `>=24.9.0 <25` · Local `qms` storage domain only, no network calls, no model calls
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **5,901** (2026-10-31 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-qms-capa); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

![dsh-qms-capa tool result card screenshot](docs/assets/dsh-qms-capa-tool-card-2026-12-13.png)

## Descripción general

`dsh-qms-capa` es un complemento local de gestión de eventos de calidad (NCR / CAPA / 8D) para DeepSeek Harness. Incorpora registros CSV de NCR de 8 columnas fijas con deduplicación por 5 campos, resuelve alias de lotes MES a identificadores de lote canónicos, evalúa instantáneas de impacto en inventario y tránsito con avisos de retirada y hace seguimiento de los ciclos de vida CAPA y 8D con compuertas de evidencia.

## Inicio rápido

1. Instala el complemento:

```sh
dsh plugin --profile web add dsh-qms-capa
```

2. Configuración mínima (`cordis.patch.yml`, requiere los servicios de host `tools` y `storageDomain`):

```yaml
- insert:
    - id: dsh-qms-capa
      name: dsh-qms-capa
```

3. Compila y verifica con la muestra incluida:

```sh
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

Desinstala con `dsh plugin --profile web remove dsh-qms-capa`.

## Capacidades principales

- **Ingesta y deduplicación de NCR**: `qms_ncr` valida el encabezado de 8 columnas y deduplica sobre `plant + material + lot + defect_code + found_date` normalizados, devolviendo los `ncr_id` existentes sin sobrescribir registros.
- **Alias de lotes e impacto de doble canal**: `qms_batch_alias` mapea códigos temporales de lote MES a IDs canónicos; `qms_impact` analiza instantáneas de `stock` e `intransit` para informar `affected`, `recall_hint` y `evidence_sha256` (lanzando `E_QMS_IMPACT_INCOMPLETE` si falta cualquiera de las dos instantáneas).
- **Máquinas de estado CAPA y 8D**: `qms_capa` asigna fechas de vencimiento según grado (A=7, B=14, C=30 días) en 6 estados; `qms_8d` rastrea D1–D8 y rechaza transiciones con menos de 10 caracteres de evidencia (`E_QMS_EVIDENCE_MISSING`).
- **Revisiones de preparación de solo lectura**: `qms_8d_check` y `qms_capa_effectiveness` inspeccionan disciplinas faltantes, vencimientos, duplicados e integridad de evidencias sin modificar el almacenamiento.

## Cómo funciona

![dsh-qms-capa workflow diagram](docs/assets/dsh-qms-capa-flow-v5-light.svg)

`qms_ncr` deduplica filas CSV en el dominio local de almacenamiento `qms`, `qms_batch_alias` normaliza códigos de lote, `qms_impact` evalúa instantáneas de inventario y tránsito y `qms_capa` / `qms_8d` gestionan el avance de estados respaldados por comprobaciones de preparación de solo lectura.

![dsh-qms-capa quickstart terminal output](docs/assets/quickstart.png)

## Comandos, herramientas e interfaz

Este es un complemento de herramientas solo para el host, sin comandos de barra diagonal, rutas web ni ranuras de UI de cliente. Registra 7 herramientas:

| Herramienta | Nivel de riesgo | Descripción |
|---|---|---|
| `qms_ncr` | R1 escritura local | Incorpora y deduplica filas CSV de NCR sobre 5 campos normalizados |
| `qms_batch_alias` | R1 escritura local | Define o resuelve alias temporales de lote a IDs canónicos de lote |
| `qms_impact` | R0 solo lectura | Evalúa lotes afectados y avisos de retirada entre instantáneas de stock y tránsito |
| `qms_capa` | R1 escritura local | Abre, clasifica y avanza registros CAPA con plazos por grado |
| `qms_8d` | R1 escritura local | Abre, actualiza y avanza registros D1–D8 con compuertas de evidencia |
| `qms_8d_check` | R0 solo lectura | Audita la integridad de D1–D8 y el estado `ready_to_close` |
| `qms_capa_effectiveness` | R0 solo lectura | Comprueba preparación para cierre CAPA, indicadores de vencimiento, duplicados y evidencias |

Consulta [docs/configuration.md](docs/configuration.md) para el esquema de almacenamiento de 4 tablas y los 8 códigos de error.

## Configuración

No se requieren claves de configuración de Schemastery. El almacenamiento reside en `$DSH_HOME/storages/qms/`. Consulta [docs/configuration.md](docs/configuration.md) para el esquema, las reglas de columnas CSV y los códigos de error.

## Límites de seguridad, permisos y limitaciones conocidas

- **Solo local y cero red**: Sin conexiones de red, LLM ni MES/ERP. Los CSV de entrada e instantáneas permanecen en solo lectura; las escrituras permanecen dentro de `$DSH_HOME/storages/qms/`.
- **Restricciones de entrada**: Requiere el encabezado CSV fijo de 8 columnas en inglés (fechas `YYYY-MM-DD`, recomendado ≤1 MB por lote). No realiza OCR; las importaciones duplicadas devuelven los IDs existentes sin upsert.
- **Alcance de revisión**: Validado con fixtures públicos/sintéticos; las herramientas de preparación asisten a los ingenieros de calidad y no sustituyen la aprobación formal de causa raíz.

## Compatibilidad

| Dimensión | Requisito |
|---|---|
| DeepSeek Harness | `>=0.4.0-alpha.1 <0.5.0-0` |
| Node.js | `>=24.9.0 <25` |
| Servicios de host | `tools`, `storageDomain` |
| Dependencias de ejecución | `fflate 0.8.3`, `zod 4.6.6` |

## Extensiones y uso avanzado

- **Composición de comprobadores de calidad**: Combínalo con `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter` y `dsh-sop-sync-check` para verificar la documentación de calidad previa junto con el seguimiento CAPA/8D.
- **Ejecuciones de prueba aisladas**: Apunta `DSH_HOME` a un directorio temporal para reproducir lotes NCR sin modificar tu perfil activo.

## Preguntas frecuentes

**¿Por qué volver a importar un NCR duplicado con una nueva cantidad no actualizó el registro?**  
La deduplicación coincide sobre los 5 campos clave normalizados y devuelve el `ncr_id` existente sin sobrescribirlo. Actualiza el registro existente o impórtalo con una nueva `found_date`.

**¿Por qué `qms_impact` devuelve `E_QMS_IMPACT_INCOMPLETE`?**  
Se requieren ambas instantáneas (`stock` e `intransit`) para que la exposición en tránsito nunca se omita silenciosamente.

**¿Por qué `qms_8d` o `qms_capa` rechazan avanzar a la siguiente etapa?**  
Avanzar requiere al menos 10 caracteres de evidencia en la disciplina 8D actual o compuerta CAPA (`root_cause`, `corrective`, `verified`); de lo contrario se devuelve `E_QMS_EVIDENCE_MISSING`.

## Ecosistema e interoperabilidad

- Usa el espacio de nombres de herramientas `qms_*` y un dominio de almacenamiento aislado `qms` (v1). Se combina con [dsh-fmea-table-check](https://github.com/PerryLink/dsh-fmea-table-check), [dsh-ppap-check](https://github.com/PerryLink/dsh-ppap-check), [dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter) y [dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check).
- Consulta [docs/family.md](docs/family.md) para ver el catálogo completo de 99 complementos PerryLink DSH.

## Desarrollo y licencia

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` ejecuta `lint`, `typecheck`, `test` y `gate:sku08`. Licenciado bajo [Apache License 2.0](LICENSE) (consulta también `NOTICE` y `THIRD-PARTY-NOTICES`). Complemento comunitario, no afiliado a DeepSeek.

<!-- automd:footer -->
<!-- /automd:footer -->
