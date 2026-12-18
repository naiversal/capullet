/**
 * Validasi data request dengan Joi.
 *
 * Skema ada di validators/schemas.js. Semua error validasi dikembalikan dengan format yang sama
 * seperti sebelumnya, sehingga frontend tidak perlu berubah:
 *   422 { success: false, message: "...", errors: { namaField: "pesan" } }
 */
const Joi = require('joi');
const { fail } = require('../config/helpers');

const OPTIONS = {
  abortEarly: false, // kumpulkan semua error sekaligus
  convert: true, // "23000" → 23000, "1" → true, trim teks, dll.
  stripUnknown: true, // field yang tidak dikenal dibuang dari hasil
};

/** Ubah error Joi → { field: pesan } (satu pesan per field; untuk array, error item masuk ke nama array). */
const toErrorMap = (error) => {
  const errors = {};
  (error?.details || []).forEach((d) => {
    const key = String(d.path[0] ?? '_');
    if (!errors[key]) errors[key] = d.message;
  });
  return errors;
};

/**
 * Validasi tanpa melempar error: { value, errors }.
 * Dipakai bila hasilnya perlu digabung dengan pengecekan database (mis. kategori harus ada).
 */
const check = (schema, data) => {
  const { value, error } = schema.validate(data ?? {}, OPTIONS);
  return { value, errors: toErrorMap(error) };
};

/**
 * Validasi lalu lempar 422 bila ada yang salah. Mengembalikan data yang sudah dibersihkan.
 * Tanpa `message`, pesan utama = pesan error pertama (berguna untuk notifikasi singkat).
 */
const validate = (schema, data, message) => {
  const { value, errors } = check(schema, data);
  const keys = Object.keys(errors);
  if (keys.length) fail(422, message || errors[keys[0]], errors);
  return value;
};

module.exports = { Joi, check, validate, toErrorMap };
