function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  const payload = { success: false, message: status >= 500 ? 'Terjadi kesalahan internal pada server.' : err.message };
  if (err.errors) payload.errors = err.errors;
  res.status(status).json(payload);
}
module.exports = { errorHandler };
