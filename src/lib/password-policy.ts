import { z } from "zod";

// Polisi kata laluan yang sama untuk semua borang (tambah admin, tukar, set semula)
export const passwordSchema = z
  .string()
  .min(8, "Kata laluan sekurang-kurangnya 8 aksara")
  .max(200, "Kata laluan terlalu panjang")
  .regex(/[A-Za-z]/, "Kata laluan mesti ada sekurang-kurangnya 1 huruf")
  .regex(/[0-9]/, "Kata laluan mesti ada sekurang-kurangnya 1 nombor");

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Nama pengguna sekurang-kurangnya 3 aksara")
  .max(32, "Nama pengguna maksimum 32 aksara")
  .regex(/^[a-z0-9._-]+$/, "Nama pengguna hanya huruf kecil, nombor, titik, sengkang atau garis bawah");

export const nameSchema = z.string().trim().min(2, "Nama sekurang-kurangnya 2 aksara").max(80);
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email("Emel tidak sah")).pipe(z.string().max(120));
