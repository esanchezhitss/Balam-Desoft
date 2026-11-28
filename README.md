# Balam-Desoft
Inicio de sesión de Balam Desoft con Next.js, Node.js y PostgreSQL. Las contraseñas se guardan con hash bcrypt y las sesiones se almacenan en la base de datos; la cookie de sesión es HttpOnly.

## Requisitos

- Node.js 20.9 o posterior
- PostgreSQL

## Configuración

```powershell
Copy-Item .env.example .env
```

Edita `.env` y configura `DATABASE_URL` con la URL de tu PostgreSQL. No compartas ni subas ese archivo al repositorio.

Instala dependencias, genera el cliente de Prisma, aplica la migración inicial y crea la primera cuenta desde la terminal. El asistente oculta la contraseña mientras la escribes:

```bash
npm install
npm run db:generate
npm run db:migrate -- --name init
npm run db:create-user
```

## Iniciar

```bash
npm run dev
```

Abre http://localhost:3000. La ruta `/` valida las credenciales y redirige al dashboard protegido; puedes cerrar sesión desde allí. No abras `index.html` como `file://` para probar la autenticación, porque las rutas Node.js se sirven desde Next.js.
