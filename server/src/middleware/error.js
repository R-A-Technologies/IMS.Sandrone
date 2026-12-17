export function errorHandler(err, _req, res, _next) {
  console.error(err);
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status <= 599
    ? err.status
    : err.message === 'Origin is not allowed by CORS.' ? 403 : 500;
  const message = status >= 500 ? 'Server error. Please try again later.' : (err.publicMessage || err.message || 'Request could not be completed.');
  res.status(status).json({ message });
}
