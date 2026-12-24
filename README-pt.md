# dsh-qms-capa

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) | [English](README-en.md) | Português

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node `>=24.9.0 <25` · Local `qms` storage domain only, no network calls, no model calls
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **5,901** (2026-10-31 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-qms-capa); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

![dsh-qms-capa tool result card screenshot](docs/assets/dsh-qms-capa-tool-card-2026-12-13.png)

## Visão geral

`dsh-qms-capa` é um plugin local de eventos de qualidade (NCR / CAPA / 8D) para DeepSeek Harness. Ele ingere logs CSV de NCR com 8 colunas fixas e deduplicação por 5 campos, resolve aliases de lote MES para IDs canônicos de lote, avalia snapshots de impacto em estoque e em trânsito com dicas de recall e acompanha ciclos de vida CAPA e 8D com portas de evidência.

## Início rápido

1. Instale o plugin:

```sh
dsh plugin --profile web add dsh-qms-capa
```

2. Configuração mínima (`cordis.patch.yml`, requer serviços do host `tools` e `storageDomain`):

```yaml
- insert:
    - id: dsh-qms-capa
      name: dsh-qms-capa
```

3. Compile e verifique com a amostra incluída:

```sh
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

Desinstale com `dsh plugin --profile web remove dsh-qms-capa`.

## Recursos principais

- **Ingestão e deduplicação de NCR**: `qms_ncr` valida o cabeçalho de 8 colunas e deduplica sobre `plant + material + lot + defect_code + found_date` normalizados, retornando valores `ncr_id` existentes sem sobrescrever registros.
- **Aliases de lote e impacto de canal duplo**: `qms_batch_alias` mapeia códigos temporários de lote MES para IDs canônicos; `qms_impact` verifica snapshots de `stock` e `intransit` para relatar `affected`, `recall_hint` e `evidence_sha256` (levantando `E_QMS_IMPACT_INCOMPLETE` se qualquer snapshot estiver ausente).
- **Máquinas de estado CAPA e 8D**: `qms_capa` atribui prazos por grau (A=7, B=14, C=30 dias) em 6 estados; `qms_8d` rastreia D1–D8 e rejeita transições com menos de 10 caracteres de evidência (`E_QMS_EVIDENCE_MISSING`).
- **Revisões de prontidão somente leitura**: `qms_8d_check` e `qms_capa_effectiveness` inspecionam disciplinas ausentes, status em atraso, duplicatas e completude de evidências sem alterar o armazenamento.

## Como funciona

![dsh-qms-capa workflow diagram](docs/assets/dsh-qms-capa-flow-v5-light.svg)

`qms_ncr` deduplica linhas CSV no domínio de armazenamento local `qms`, `qms_batch_alias` normaliza códigos de lote, `qms_impact` avalia snapshots de estoque e em trânsito, e `qms_capa` / `qms_8d` gerenciam a progressão de estado apoiados por verificações de prontidão somente leitura.

![dsh-qms-capa quickstart terminal output](docs/assets/quickstart.png)

## Comandos, ferramentas e interface

Este é um plugin de ferramentas exclusivo do host, sem comandos de barra, rotas web ou slots de UI no cliente. Ele registra 7 ferramentas:

| Ferramenta | Nível de risco | Descrição |
|---|---|---|
| `qms_ncr` | R1 escrita local | Ingere e deduplica linhas CSV de NCR em 5 campos normalizados |
| `qms_batch_alias` | R1 escrita local | Define ou resolve aliases temporários de lote para IDs canônicos |
| `qms_impact` | R0 somente leitura | Avalia lotes afetados e dicas de recall em snapshots de estoque e em trânsito |
| `qms_capa` | R1 escrita local | Abre, classifica e avança registros CAPA com prazos baseados no grau |
| `qms_8d` | R1 escrita local | Abre, atualiza e avança registros D1–D8 com portas de evidência |
| `qms_8d_check` | R0 somente leitura | Audita completude de D1–D8 e status `ready_to_close` |
| `qms_capa_effectiveness` | R0 somente leitura | Verifica prontidão de encerramento CAPA, sinalizadores de atraso, duplicatas e evidências |

Consulte [docs/configuration.md](docs/configuration.md) para o esquema de armazenamento de 4 tabelas e todos os 8 códigos de erro.

## Configuração

Nenhuma chave de configuração Schemastery é necessária. O armazenamento fica em `$DSH_HOME/storages/qms/`. Consulte [docs/configuration.md](docs/configuration.md) para esquema, regras de colunas CSV e códigos de erro.

## Limites de segurança, permissões e limitações conhecidas

- **Somente local e zero rede**: Sem conexões de rede, LLM ou MES/ERP. CSVs de entrada e snapshots permanecem somente leitura; gravações ficam dentro de `$DSH_HOME/storages/qms/`.
- **Restrições de entrada**: Exige o cabeçalho CSV fixo de 8 colunas em inglês (datas `YYYY-MM-DD`, recomendado ≤1 MB por lote). Não executa OCR; importações duplicadas retornam IDs existentes sem upsert.
- **Escopo de revisão**: Validado com fixtures públicos/sintéticos; ferramentas de prontidão auxiliam engenheiros de qualidade e não substituem aprovação formal de causa raiz.

## Compatibilidade

| Dimensão | Requisito |
|---|---|
| DeepSeek Harness | `>=0.4.0-alpha.1 <0.5.0-0` |
| Node.js | `>=24.9.0 <25` |
| Serviços do host | `tools`, `storageDomain` |
| Dependências de execução | `fflate 0.8.3`, `zod 4.6.6` |

## Extensões e uso avançado

- **Composição de verificadores de qualidade**: Combine com `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter` e `dsh-sop-sync-check` para verificar documentação de qualidade anterior junto com o rastreamento CAPA/8D.
- **Execuções de teste isoladas**: Aponte `DSH_HOME` para um diretório temporário para reproduzir lotes NCR sem modificar seu perfil ativo.

## Perguntas frequentes

**Por que reimportar um NCR duplicado com uma nova quantidade não atualizou o registro?**  
A deduplicação corresponde aos 5 campos-chave normalizados e retorna o `ncr_id` existente sem sobrescrevê-lo. Atualize o registro existente ou importe sob uma nova `found_date`.

**Por que `qms_impact` retorna `E_QMS_IMPACT_INCOMPLETE`?**  
Ambos os snapshots (`stock` e `intransit`) são obrigatórios para que a exposição em trânsito nunca seja ignorada silenciosamente.

**Por que `qms_8d` ou `qms_capa` rejeitam avançar para a próxima etapa?**  
Avançar exige pelo menos 10 caracteres de evidência na disciplina 8D atual ou porta CAPA (`root_cause`, `corrective`, `verified`); caso contrário `E_QMS_EVIDENCE_MISSING` é retornado.

## Ecossistema e interoperabilidade

- Usa o namespace de ferramentas `qms_*` e um domínio de armazenamento isolado `qms` (v1). Combina com [dsh-fmea-table-check](https://github.com/PerryLink/dsh-fmea-table-check), [dsh-ppap-check](https://github.com/PerryLink/dsh-ppap-check), [dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter) e [dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check).
- Consulte [docs/family.md](docs/family.md) para o catálogo completo de 99 plugins PerryLink DSH.

## Desenvolvimento e licença

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` executa `lint`, `typecheck`, `test` e `gate:sku08`. Licenciado sob [Apache License 2.0](LICENSE) (veja também `NOTICE` e `THIRD-PARTY-NOTICES`). Plugin comunitário, sem afiliação com a DeepSeek.

<!-- automd:footer -->
<!-- /automd:footer -->
