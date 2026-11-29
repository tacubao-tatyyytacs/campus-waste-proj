module.exports = (err, req, res, next) => {
  console.error(err);

  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ error: 'Some of the submitted data is invalid.' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'That record already exists.' });
  }

  const status = err.status || 500;
  res.status(status).json({
    error: status === 500 ? 'Internal server error' : err.message,
  });
};