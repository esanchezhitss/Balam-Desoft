import { input, password } from "@inquirer/prompts";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma";

async function main() {
  const email = (await input({ message: "Correo electrónico de la cuenta:" })).trim().toLowerCase();

  if (!z.string().email().max(320).safeParse(email).success) {
    throw new Error("El correo electrónico no es válido.");
  }

  const firstPassword = await password({
    message: "Contraseña (mínimo 12 caracteres):",
    mask: "*",
  });

  if (firstPassword.length < 12 || firstPassword.length > 128) {
    throw new Error("La contraseña debe tener entre 12 y 128 caracteres.");
  }

  const confirmation = await password({ message: "Confirma la contraseña:", mask: "*" });

  if (firstPassword !== confirmation) {
    throw new Error("Las contraseñas no coinciden.");
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) throw new Error("Ya existe una cuenta con ese correo.");

  const passwordHash = await bcrypt.hash(firstPassword, 12);
  await prisma.user.create({ data: { email, passwordHash } });
  console.log(`Cuenta creada para ${email}.`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "No se pudo crear la cuenta.");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });