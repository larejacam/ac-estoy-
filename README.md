# Acá estoy (v0.0.1)

Aplicación mobile-first de bienestar, calma y reducción de estrés en español rioplatense, en modo oscuro suave.

## Funciones principales

- **Respiración y latido suave:** guía visual orgánica sin cronómetros ni relojes, más modo **Solo respirar** a pantalla completa.
- **Tarjetas para este momento:** mazo deslizable con recordatorios breves para bajar picos de ansiedad o estrés (incluye aviso médico discreto al pie).
- **Necesito bajar un cambio:** minijuegos antiestrés sin puntajes ni límites de tiempo (teclas táctiles, tirar dados, burbujas y **Ondas Plus**).
- **Cuentas y Plan Plus:** integración con Firebase Auth (Google) + Cloud Firestore (`users/{uid}`) y **Modo Demo Local** activable al instante.
- **Panel de Administrador (`lareja@gmail.com`):** listado de usuarios, activación/desactivación de Plan Plus, suspensión y eliminación con confirmación.

## Desarrollo local

```bash
npm install
npm run dev
```

## Compilar web (`dist/`)

```bash
npm run build
```

## Empaquetar para Android con Capacitor

El archivo `capacitor.config.json` ya está configurado (`com.acaestoy.app`).

```bash
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```

También se incluye un workflow de GitHub Actions en `.github/workflows/android-apk.yml` para generar el archivo `app-debug.apk` automáticamente en la pestaña **Actions → Artifacts** de tu repositorio.
