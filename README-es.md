# dsh-qms-capa

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (adaptado al modo predeterminado PTC `0.4.1-alpha.1`) · Node `^24.22.3 || >=26.13.1` · Solo dominio de almacenamiento local `qms`, sin red ni llamadas a modelos
<!-- /automd:compat -->

![Captura de tarjeta de resultados dsh-qms-capa](docs/assets/dsh-qms-capa-tool-card-2026-12-13.png)

## Descripción general

`dsh-qms-capa` es un complemento local de gestión de eventos de calidad (NCR / CAPA / 8D) para DeepSeek Harness. Importa registros CSV de NCR de 8 columnas fijas con deduplicación por 5 campos, resuelve alias de lotes MES a IDs canónicos, evalúa instantáneas de inventario y tránsito con alertas de retirada y controla el ciclo de vida de CAPA y 8D mediante compuertas de evidencia.

## Inicio rápido

1. Instale el complemento:

```sh
dsh plugin --profile web add dsh-qms-capa
```

### Pruebe esto primero tras instalar

> 我有一批 NCR 不良记录，帮我入库去重，再查出这个批次在库存和途中命中了多少。

*(Ejemplo incluido: `samples/quickstart/input/ncrs.csv`)*

2. Configuración mínima (`cordis.patch.yml`, requiere servicios de host `tools` y `storageDomain`):

```yaml
- insert:
    - id: dsh-qms-capa
      name: dsh-qms-capa
```

3. Compile y verifique con el ejemplo incluido:

```sh
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

Desinstalación: `dsh plugin --profile web remove dsh-qms-capa`.

## Capacidades principales

- **Ingesta y deduplicación de NCR**: `qms_ncr` valida el encabezado fijo de 8 columnas y deduplica por `plant + material + lot + defect_code + found_date` sin sobrescribir registros existentes.
- **Alias de lote e impacto dual**: `qms_batch_alias` asigna códigos temporales MES a lotes canónicos; `qms_impact` analiza `stock` e `intransit` devolviendo `affected`, `recall_hint` y `evidence_sha256` (devuelve `E_QMS_IMPACT_INCOMPLETE` si falta cualquiera).
- **Máquinas de estado CAPA y 8D**: `qms_capa` asigna vencimientos por grado (A=7, B=14, C=30 días) y `qms_8d` gestiona D1–D8 rechazando transiciones con menos de 10 caracteres de evidencia (`E_QMS_EVIDENCE_MISSING`).
- **Revisiones de preparación de solo lectura**: `qms_8d_check` y `qms_capa_effectiveness` auditan pasos faltantes, vencimientos, duplicados y evidencias sin modificar el almacenamiento.

## Cómo funciona

![Diagrama de flujo dsh-qms-capa](docs/assets/dsh-qms-capa-flow-v5-light.svg)

`qms_ncr` ingesta y deduplica filas CSV en el dominio local `qms`, `qms_batch_alias` normaliza lotes, `qms_impact` evalúa inventario y tránsito, y `qms_capa` / `qms_8d` gestionan el avance respaldados por comprobaciones de solo lectura.

![Salida de terminal quickstart dsh-qms-capa](docs/assets/quickstart.png)

## Comandos, herramientas e interfaz

Complemento de herramientas solo en host (sin comandos slash, rutas web ni paneles de cliente) con 7 herramientas:

| Herramienta | Nivel de riesgo | Descripción |
|---|---|---|
| `qms_ncr` | R1 escritura local | Ingresa y deduplica filas CSV de NCR por 5 campos normalizados |
| `qms_batch_alias` | R1 escritura local | Define o resuelve alias de lotes temporales a IDs canónicos |
| `qms_impact` | R0 solo lectura | Evalúa lotes afectados y alertas de retirada en inventario y tránsito |
| `qms_capa` | R1 escritura local | Crea, clasifica y avanza CAPA con fechas límite por grado |
| `qms_8d` | R1 escritura local | Crea, actualiza y avanza registros D1–D8 con compuertas de evidencia |
| `qms_8d_check` | R0 solo lectura | Audita integridad D1–D8 y estado `ready_to_close` |
| `qms_capa_effectiveness` | R0 solo lectura | Comprueba cierre de CAPA, vencimientos, duplicados y evidencias |

Consulte el esquema de 4 tablas y los 8 códigos de error en [docs/configuration.md](docs/configuration.md).

## Configuración

No requiere claves de configuración Schemastery. La raíz de almacenamiento se controla mediante `DSH_HOME` (por defecto `$DSH_HOME/storages/qms/`). Consulte [docs/configuration.md](docs/configuration.md).

## Límites de seguridad, permisos y limitaciones conocidas

- **Solo local y sin red**: Sin red, LLM ni conexiones MES/ERP; las entradas permanecen en solo lectura y las escrituras se limitan a `$DSH_HOME/storages/qms/`.
- **Restricciones de entrada**: Requiere CSV UTF-8 de 8 columnas en inglés (`YYYY-MM-DD`, ≤1 MB recomendado por lote); sin OCR y sin sobrescritura de duplicados.
- **Alcance de revisión**: Validado con datos públicos/sintéticos; las verificaciones de preparación asisten al ingeniero de calidad y no sustituyen la aprobación formal.

## Compatibilidad

| Dimensión | Requisito |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` (adaptado al modo predeterminado PTC `0.4.1-alpha.1`) |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| Servicios de host | `tools`, `storageDomain` |
| Dependencias en ejecución | `fflate 0.8.3`, `zod 4.6.6` |

## Extensiones y uso avanzado

- **Combinación con verificadores de calidad**: Úselo junto con `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter` y `dsh-sop-sync-check`.
- **Pruebas aisladas**: Apunte `DSH_HOME` a un directorio temporal para probar lotes sin alterar su perfil activo.

## FAQ

**¿Por qué al reimportar una NCR duplicada con nueva `quantity` no se actualiza?**
La deduplicación por 5 campos devuelve el `ncr_id` existente sin sobrescribirlo. Actualice el registro existente o importe con una nueva `found_date`.

**¿Por qué `qms_impact` devuelve `E_QMS_IMPACT_INCOMPLETE`?**
Se requieren tanto la instantánea `stock` como `intransit` para no omitir exposición en tránsito.

**¿Por qué `qms_8d` o `qms_capa` rechaza avanzar a la siguiente etapa?**
Avanzar exige al menos 10 caracteres de evidencia en la disciplina 8D o compuerta CAPA actual (`root_cause`, `corrective`, `verified`); en caso contrario devuelve `E_QMS_EVIDENCE_MISSING`.

## Ecosistema e interoperabilidad

- Usa el espacio de nombres `qms_*` y el dominio aislado `qms` (v1), interoperando con `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter` y `dsh-sop-sync-check`.
- Consulte el catálogo completo en [docs/family.md](docs/family.md).

## Desarrollo y licencia

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` ejecuta `lint`, `typecheck`, `test`, `check:readmes` y `gate:sku08`. Licenciado bajo [Apache License 2.0](LICENSE) (véanse `NOTICE` y `THIRD-PARTY-NOTICES`). Complemento comunitario, sin afiliación con DeepSeek.

<!-- automd:footer -->
<!-- /automd:footer -->
