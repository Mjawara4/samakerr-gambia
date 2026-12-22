import app from './app.mjs';

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(PORT, HOST, () => {
  console.log(`SamaKerr Gambia running at http://localhost:${PORT}`);
});
