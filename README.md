# Cloudflare Pages Frontend

Este directorio es el frontend estatico para desplegar en Cloudflare Pages.

## Antes de subir

1. Edita `config.js`
2. Pon tu API real:

```js
window.DASHBOARD_CONFIG = {
  apiBaseUrl: 'https://api-panel.tudominio.com'
};
```

## En Cloudflare Pages

- Framework preset: `None`
- Build command: vacio
- Build output directory: `dashboard-pages`

## Backend esperado

Este frontend espera una API Node separada corriendo este repo con:

- `CLEAN_BOOT_DISABLE_DASHBOARD=false`
- `DASHBOARD_ENABLED=true`
- `DASHBOARD_API_ONLY=true`
- `DASHBOARD_API_PUBLIC_URL=https://api-panel.tudominio.com`
- `DASHBOARD_FRONTEND_URL=https://panel.tudominio.com`
- `DASHBOARD_CORS_ORIGINS=https://panel.tudominio.com`

## Auth

Si usas Cloudflare Access, protege:

- `panel.tudominio.com`
- `api-panel.tudominio.com`

y usa el mismo correo/dominio permitido.
