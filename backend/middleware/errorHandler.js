module.exports = (err, req, res, next) => {
  console.error(err);

  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ error: 'Some of the submitted data is invalid.' });
  }
  if (err.code === 11000) {
    return res.status(409).json({ error: 'That record already exists.' });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'The upload is too large. Photos can be up to 5 MB.' });
  }

  const status = err.status || 500;
  res.status(status).json({
    error: status === 500 ? 'Internal server error' : err.message,
  });
};