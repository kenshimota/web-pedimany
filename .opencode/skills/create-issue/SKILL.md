---
name: Create Issue
description: Draft a local issue in docs/issues/ as historical record of a proposed web/PWA app change, ready to publish later with gh.
---

# Create Issue

Crea el borrador local del issue en `docs/issues/` sin publicarlo todavía en GitHub. Esto mantiene un histórico versionado de los cambios planteados sobre la app web/PWA.

## Pasos

1. Comprueba el contexto en `AGENTS.md`, el código existente y `docs/issues/` para evitar duplicados.
2. Crea `docs/issues/<slug-corto>.md` con este formato:

```markdown
---
title: <título claro>
status: to-do
labels: [to-do]
area: web
---

## Contexto
<problema de negocio o técnico>

## Cambios propuestos en la app
<pantallas, componentes, rutas, hooks, modelos, servicios, configuración PWA o integración con el API afectados>

## Criterios de aceptación
- [ ] <criterio verificable>

## Consideraciones de seguridad
<autenticación, tokens, validación, datos de clientas, pagos, PWA/service worker>

## Dependencias y bloqueos
<incluye si hay un servicio emitido pero no cobrado por completo>
```

3. Usa kebab-case único para `<slug-corto>`.
4. Valida que el issue incluya criterios de aceptación verificables y el impacto explícito en la app.
5. No ejecutes `gh` en esta skill; una vez listo el borrador, usa la skill `upload-issue` para publicarlo en GitHub y que el usuario pueda leerlo.
6. Informa al usuario de la ruta del borrador y de que el issue no puede delegarse al flujo de desarrollo ni implementarse hasta que lo lea y confirme explícitamente que autoriza comenzar.
