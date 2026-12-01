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

Para habilitar la creación de cuentas desde el dashboard, configura también
`ADMIN_EMAIL` en `.env` con el correo de una cuenta existente. Solo esa cuenta
podrá acceder al formulario y crear usuarios; sin esta variable, el formulario
permanece deshabilitado. Reinicia el servidor después de cambiarla. Las nuevas
contraseñas deben tener al menos 12 caracteres y un máximo de 72 bytes UTF-8.

```env
ADMIN_EMAIL="administrador@ejemplo.com"
```

Instala dependencias, genera el cliente de Prisma, aplica la migración inicial y crea la primera cuenta desde la terminal. El asistente oculta la contraseña mientras la escribes:

```bash
npm : No se puede cargar el archivo C:\Program Files\nodejs\npm.ps1 porque la ejecución 
de scripts está deshabilitada en este sistema. Para obtener más información, consulta el 
tema about_Execution_Policies en https:/go.microsoft.com/fwlink/?LinkID=135170.
En línea: 1 Carácter: 1
+ npm install
```

## Iniciar

```bash
npm run dev
```

Abre np. La ruta `/` valida las credenciales y redirige al dashboard protegido; puedes cerrar sesión desde allí. No abras `index.html` como `file://` para probar la autenticación, porque las rutas Node.js se sirven desde Next.js.
